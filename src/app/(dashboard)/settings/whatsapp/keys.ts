/** The WhatsApp messages, in the order the dashboard shows them (shared by the page, the form and the save action). */
export const MESSAGE_KEYS = ["ask", "confirm", "tracking", "backInStock"] as const;
export type MessageKey = (typeof MESSAGE_KEYS)[number];
