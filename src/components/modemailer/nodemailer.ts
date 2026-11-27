import nodemailer from "nodemailer";

export const transport = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.SMTP_USER || "romanroskanuk74@gmail.com",
    pass: process.env.SMTP_PASS || "zxvl krax yacg uhvv",
  },
});
