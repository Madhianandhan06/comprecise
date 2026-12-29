import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SnapShrink — Camera to Compressed Image",
  description: "Capture, compress, and save an image privately in your browser.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
