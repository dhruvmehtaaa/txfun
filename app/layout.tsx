import type { Metadata } from "next";
import { Big_Shoulders, Libre_Franklin, Courier_Prime } from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "@/lib/auth-context";

const bigShoulders = Big_Shoulders({
  variable: "--font-shoulders",
  weight: ["500", "700", "800", "900"],
  subsets: ["latin"],
});

const libreFranklin = Libre_Franklin({
  variable: "--font-franklin",
  subsets: ["latin"],
});

const courierPrime = Courier_Prime({
  variable: "--font-courier",
  weight: ["400", "700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Tx.fun: Sports Prediction Platform",
  description: "Predict sports outcomes with real-time odds",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${bigShoulders.variable} ${libreFranklin.variable} ${courierPrime.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-bg text-ink">
        <AuthProvider>
          {children}
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                background: "#241f18",
                color: "#f3ecdf",
                border: "1px solid #35301f",
                fontFamily: "var(--font-franklin)",
                fontSize: "14px",
              },
            }}
          />
        </AuthProvider>
      </body>
    </html>
  );
}
