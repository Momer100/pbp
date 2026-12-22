import "@fontsource-variable/inter/index.css";
import "./style.css";
export const metadata = {
  title: "Pro Brush Manager",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/roller.svg", apple: "/180.png" },
  robots: { index: false },
};
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#123252",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IE">
      <body>{children}</body>
    </html>
  );
}
