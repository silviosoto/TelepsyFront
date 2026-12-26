import { Navbar } from "@/components/Navbar";
import { CTA } from "@/components/sections/CTA";
import { FAQ } from "@/components/sections/FAQ";
import { FeaturedSpecialists } from "@/components/sections/FeaturedSpecialists";
import { Features } from "@/components/sections/Features";
import { Footer } from "@/components/sections/Footer";
import { ForPsychologists } from "@/components/sections/ForPsychologists";
import { Hero } from "@/components/sections/Hero";
import { Solution } from "@/components/sections/Solution";
import { Testimonials } from "@/components/sections/Testimonials";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tu psicólogo ideal en Colombia | Salumia",
  description: "Encuentra y agenda citas con los mejores psicólogos verificados en Colombia. Terapia online personalizada para ansiedad, depresión, pareja y más.",
  openGraph: {
    title: "Encuentra tu psicólogo ideal en minutos | Salumia",
    description: "La red de profesionales de la salud mental más confiable de Colombia.",
  }
};

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col bg-background selection:bg-primary/20 selection:text-primary">
      <Navbar />
      <Hero />
      <Solution />
      <FeaturedSpecialists />
      <Features />
      <ForPsychologists />
      <Testimonials />
      <FAQ />
      <CTA />
      <Footer />
    </main>
  );
}
