import { FlipbookApp } from "@/components/flipbook-app";
import { LanguageProvider } from "@/components/language-provider";

export default function Home() {
  return (
    <LanguageProvider>
      <FlipbookApp />
    </LanguageProvider>
  );
}
