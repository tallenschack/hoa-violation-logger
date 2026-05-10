import './globals.css';

export const metadata = {
  title: 'HOA Violation Logger',
  description: 'AI-powered HOA violation documentation',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}