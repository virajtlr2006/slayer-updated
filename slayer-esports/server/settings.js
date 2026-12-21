// Settings. Secrets are NOT written here: on the server they live in /etc/slayer.env (created by deploy/setup-server.sh).
module.exports = {
  PORT: process.env.PORT || 3000,
  SITE_URL: process.env.SITE_URL || "",                 // e.g. https://slayeresports.in  (used in the password-reset email)
  MAX_SUBMISSIONS_PER_HOUR: 10,                         // per visitor IP, for the public forms
  MAIL: {                                               // email sent to applicants you mark "accepted", and password-reset email
    HOST: "smtp.gmail.com", PORT: 465, SECURE: true,
    USER: process.env.MAIL_USER || "",                  // Gmail address
    PASS: process.env.MAIL_PASS || "",                  // Gmail App Password (not your normal password)
    FROM_NAME: "Slayer Esports",
    FROM_EMAIL: "",
    REPLY_TO: "",
    TRIAL_MESSAGE: "Our team will contact you shortly with the trial date, time and format.",
    TEST_MODE: process.env.MAIL_TEST === "1"           // true = print the email in the terminal instead of sending
  }
};
