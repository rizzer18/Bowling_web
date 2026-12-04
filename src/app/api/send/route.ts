import { transport } from "@/components/modemailer/nodemailer";
import { MailSend } from "@/interfaces/mailSend";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import {
  addReservation,
  areSlotsAvailable,
  deleteReservationById,
  getAvailabilityForDate,
  getPragueNow,
  readStoredReservations,
} from "@/lib/reservations";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);

  // Protected Admin List Endpoint (never accessible without signed HttpOnly cookie)
  if (searchParams.get("admin") === "1") {
    const isAdmin = await isAdminAuthenticated();
    if (!isAdmin) {
      return NextResponse.json({ message: "Neautorizovaný přístup" }, { status: 401 });
    }
    const reservations = await readStoredReservations();
    const { todayIso } = getPragueNow();
    return NextResponse.json(
      { reservations, todayIso },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      }
    );
  }

  // Public Availability Endpoint (returns ONLY anonymized slot statuses)
  const date = searchParams.get("date");
  const tema = searchParams.get("tema") || "Rezervace bowling";

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ message: "Neplatné datum" }, { status: 400 });
  }

  const availability = await getAvailabilityForDate(date, tema);

  return NextResponse.json(availability, {
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
    },
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // Protected Admin Manual Reservation Creation
    if (body.adminCreate === true) {
      const isAdmin = await isAdminAuthenticated();
      if (!isAdmin) {
        return NextResponse.json({ message: "Neautorizovaný přístup" }, { status: 401 });
      }

      if (
        !body.date ||
        !body.tema ||
        !Array.isArray(body.slots) ||
        body.slots.length === 0 ||
        !body.fullname
      ) {
        return NextResponse.json(
          { message: "Vyplňte datum, jméno/popis a vyberte alespoň jeden čas." },
          { status: 400 }
        );
      }

      const record = await addReservation({
        date: String(body.date),
        tema: String(body.tema),
        lanes: Number(body.lanes) || 1,
        slots: [...body.slots].sort(),
        time: String(body.time || body.slots.join(", ")),
        fullname: String(body.fullname),
        telefon: body.telefon ? String(body.telefon) : "",
        email: body.email ? String(body.email) : "",
        osob: Number(body.osob) || 1,
        note: body.note ? String(body.note) : "",
        source: "admin",
      });

      return NextResponse.json({ reservation: record, status: 200 });
    }

    // Public Customer Reservation Submission
    const data: MailSend = body;

    if (
      !data.date ||
      !data.email ||
      !data.fullname ||
      !data.souhlas ||
      !data.osob ||
      !data.telefon ||
      !data.tema ||
      !data.time ||
      !Array.isArray(data.slots) ||
      data.slots.length === 0
    ) {
      return NextResponse.json(
        { message: "Vyplňte prosím všechna povinná pole a vyberte volný čas." },
        { status: 400 }
      );
    }

    const requestedLanes =
      data.tema === "Rezervace bowling" && Number(data.lanes) === 2 ? 2 : 1;

    const available = await areSlotsAvailable(
      data.date,
      data.tema,
      data.slots,
      requestedLanes
    );
    if (!available) {
      return NextResponse.json(
        {
          message:
            requestedLanes === 2
              ? "Pro vybraný čas již nejsou volné obě dráhy. Zvolte jiný čas nebo 1 dráhu."
              : "Vybraný čas je již obsazen nebo mimo otevírací dobu.",
        },
        { status: 409 }
      );
    }

    const fromAddress = process.env.SMTP_USER || "romanroskanuk74@gmail.com";
    const toAddress = process.env.SMTP_TO || "endzevych@icloud.com";
    const lanesLabel =
      data.tema === "Rezervace bowling"
        ? ` (${requestedLanes === 2 ? "2 dráhy" : "1 dráha"})`
        : "";

    await transport.sendMail({
      from: fromAddress,
      to: toAddress,
      subject: `${data.tema}${lanesLabel} – ${data.date} (${data.time})`,
      text: `${data.tema}${lanesLabel} | ${data.fullname} | ${data.date} ${data.time} | Tel: ${data.telefon}`,
      html: `
  <div style="font-family: Arial, sans-serif; color: #111; max-width: 560px; line-height: 1.6;">
    <h2 style="margin-bottom: 16px;">${data.tema}${lanesLabel}</h2>
    <ul style="list-style: none; padding: 0; margin: 0;">
      <li><strong>Повне ім'я:</strong> ${data.fullname}</li>
      <li><strong>Телефон:</strong> ${data.telefon}</li>
      <li><strong>Email:</strong> ${data.email}</li>
      <li><strong>Кількість осіб:</strong> ${data.osob}</li>
      ${
        data.tema === "Rezervace bowling"
          ? `<li><strong>Кількість доріжок:</strong> ${requestedLanes}</li>`
          : ""
      }
      <li><strong>Дата резервації:</strong> ${data.date}</li>
      <li><strong>Час резервації:</strong> ${data.time}</li>
      <li><strong>Погодження GDPR:</strong> ${data.souhlas ? "Так" : "Ні"}</li>
      ${
        data.Poznamka
          ? `<li><strong>Примітка:</strong> ${data.Poznamka}</li>`
          : ""
      }
    </ul>
  </div>
`,
    });

    const created = await addReservation({
      date: data.date,
      tema: data.tema,
      lanes: requestedLanes,
      slots: data.slots,
      time: data.time,
      fullname: data.fullname,
      telefon: data.telefon,
      email: data.email,
      osob: data.osob,
      note: data.Poznamka || "",
      source: "web",
    });

    return NextResponse.json({
      message: "Rezervace úspěšně odeslána",
      reservationId: created.id,
      status: 200,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { message: "Nepodařilo se odeslat rezervaci. Zkuste to prosím znovu." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) {
    return NextResponse.json({ message: "Neautorizovaný přístup" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ message: "Chybí ID rezervace" }, { status: 400 });
  }

  const deleted = await deleteReservationById(id);
  if (!deleted) {
    return NextResponse.json({ message: "Rezervace nebyla nalezena" }, { status: 404 });
  }

  return NextResponse.json({ deleted: true });
}
