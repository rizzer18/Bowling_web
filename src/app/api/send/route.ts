import { transport } from "@/components/modemailer/nodemailer";
import { MailSend } from "@/interfaces/mailSend";
import {
  addReservation,
  areSlotsAvailable,
  getAvailabilityForDate,
} from "@/lib/reservations";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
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
    const data: MailSend = await req.json();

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

    const available = await areSlotsAvailable(data.date, data.tema, data.slots);
    if (!available) {
      return NextResponse.json(
        { message: "Vybraný čas je již obsazen nebo mimo otevírací dobu." },
        { status: 409 }
      );
    }

    const fromAddress = process.env.SMTP_USER || "romanroskanuk74@gmail.com";
    const toAddress = process.env.SMTP_TO || "endzevych@icloud.com";

    await transport.sendMail({
      from: fromAddress,
      to: toAddress,
      subject: `${data.tema} – ${data.date} (${data.time})`,
      text: `${data.tema} | ${data.fullname} | ${data.date} ${data.time} | Tel: ${data.telefon}`,
      html: `
  <div style="font-family: Arial, sans-serif; color: #111; max-width: 560px; line-height: 1.6;">
    <h2 style="margin-bottom: 16px;">${data.tema}</h2>
    <ul style="list-style: none; padding: 0; margin: 0;">
      <li><strong>Повне ім'я:</strong> ${data.fullname}</li>
      <li><strong>Телефон:</strong> ${data.telefon}</li>
      <li><strong>Email:</strong> ${data.email}</li>
      <li><strong>Кількість осіб:</strong> ${data.osob}</li>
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

    await addReservation({
      date: data.date,
      tema: data.tema,
      slots: data.slots,
    });

    return NextResponse.json({
      message: "Rezervace úspěšně odeslána",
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
