import Link from "next/link";
import { Screen, Title } from "@/components/ui";

export const metadata = { title: "Privacidad" };

const sections: [string, string][] = [
  [
    "Qué guardamos",
    "Tu nombre, tu email y tu foto de Google (o la foto que subas), los grupos en los que estás, tus ideas de regalo y los mensajes del chat anónimo.",
  ],
  [
    "Quién ve qué",
    "Los demás integrantes ven tu nombre y tu foto, nunca tu email. Tus ideas de regalo las ves vos y, después del sorteo, solo quien te regala. Nadie, ni quien organiza, puede ver todas las asignaciones.",
  ],
  [
    "Para qué lo usamos",
    "Solo para que funcione el amigo invisible. No vendemos ni compartimos tus datos, no mandamos publicidad y no usamos cookies de seguimiento.",
  ],
  [
    "Dónde se guarda",
    "Usamos Clerk para el inicio de sesión con Google, Convex como base de datos y Vercel para alojar la app.",
  ],
  [
    "Borrar tus datos",
    "Quien organiza un grupo puede borrarlo con todo su contenido. Para borrar tu cuenta, escribinos al email de soporte que aparece en la pantalla de inicio de sesión de Google.",
  ],
];

export default function Privacy() {
  return (
    <Screen>
      <div className="mt-6">
        <Title>Privacidad</Title>
      </div>
      <div className="mt-8 flex flex-col gap-5">
        {sections.map(([title, body]) => (
          <section key={title} className="rounded-[22px] bg-denim-deep p-4">
            <h2 className="font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-pretty text-on-denim">{body}</p>
          </section>
        ))}
      </div>
      <Link href="/" className="mt-8 text-center text-sm font-semibold underline">
        Volver al inicio
      </Link>
    </Screen>
  );
}
