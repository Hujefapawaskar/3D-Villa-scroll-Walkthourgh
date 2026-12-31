/** Rules for a viewing request, shared by the form and the API so both say the same thing. */
export const HOURS = [
  { id: "morning", label: "Morning", time: "10:00", note: "Clear light, calm water" },
  { id: "golden", label: "Golden hour", time: "18:30", note: "The hour the house was drawn for" },
  { id: "dark", label: "After dark", time: "21:00", note: "Lit from within" },
];

const words = (value) => (typeof value === "string" ? value.trim() : ""); // a request can hold anything

export function checkViewing({ name, email, day, hour, message = "" }) {
  const errors = {};
  if (words(name).length < 2) errors.name = "Enter your name so we know who to expect.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(words(email))) errors.email = "Enter an email address like name@example.com.";
  const date = new Date(`${words(day)}T12:00:00`);
  if (Number.isNaN(date.getTime())) errors.day = "Choose a day for your visit.";
  else if (date.getTime() < Date.now()) errors.day = "Choose a day after today.";
  if (!HOURS.some(({ id }) => id === hour)) errors.hour = "Choose an hour.";
  if (typeof message !== "string" || message.length > 1000) errors.message = "Keep your note under 1,000 characters.";
  return errors;
}
