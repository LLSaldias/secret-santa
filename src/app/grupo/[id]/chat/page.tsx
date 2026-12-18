"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { SignedInOnly } from "@/components/Providers";
import {
  BackToGroup,
  ErrorText,
  Icon,
  Loading,
  Screen,
  Secret,
  useRun,
} from "@/components/ui";

export default function ChatPage() {
  return (
    <SignedInOnly>
      <Chat />
    </SignedInOnly>
  );
}

const time = (ms: number) =>
  new Date(ms).toLocaleString("es-AR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

function Chat() {
  const groupId = useParams<{ id: string }>().id as Id<"groups">;
  const side = useSearchParams().get("con") === "amigo" ? "friend" : "santa";
  const data = useQuery(api.chat.thread, { groupId, side });
  const send = useMutation(api.chat.send);
  const markRead = useMutation(api.chat.markRead);
  const { error, pending, run } = useRun();
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const count = data?.messages.length ?? 0;

  useEffect(() => {
    if (!data) return;
    end.current?.scrollIntoView({ block: "end" });
    markRead({ groupId, side }).catch(() => {});
    // Re-run only when a message arrives, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, side, groupId]);

  if (data === undefined) return <Loading />;
  if (data === null) {
    return (
      <Screen>
        <BackToGroup groupId={groupId} />
        <div className="m-auto flex flex-col items-center gap-3 text-center">
          <h1 className="text-2xl font-light">
            Este chat todavía no está disponible
          </h1>
          <p className="text-on-denim">
            {side === "friend"
              ? "Primero descubrí a quién le regalás."
              : "Se abre cuando se hace el sorteo."}
          </p>
        </div>
      </Screen>
    );
  }

  return (
    <Screen>
      <BackToGroup groupId={groupId} />
      <header className="mt-4 flex flex-col gap-1">
        <h1 className="text-[30px] leading-[1.1] font-light">
          Chat con{" "}
          {side === "friend" ? <Secret align="inline" dark>{data.title}</Secret> : data.title}
        </h1>
        <p className="text-sm text-on-denim">
          {side === "friend"
            ? 'No sabe que sos vos: te ve como "Tu amigo invisible". Ojo con cómo escribís.'
            : "No sabés quién es, y no hay forma de verlo. Preguntale lo que quieras."}
        </p>
      </header>

      <ol className="mt-6 flex flex-1 flex-col gap-2" aria-live="polite">
        {data.messages.length === 0 && (
          <li className="m-auto text-center text-sm text-on-denim">
            {side === "friend"
              ? "Preguntale por talles, colores o gustos."
              : "Todavía no hay mensajes."}
          </li>
        )}
        {data.messages.map((m) => (
          <li
            key={m.id}
            className={`flex max-w-[85%] flex-col gap-1 rounded-[20px] px-4 py-2 ${
              m.mine
                ? "self-end rounded-br-md bg-pink text-pink-ink"
                : "self-start rounded-bl-md bg-white text-ink"
            }`}
          >
            <span className="sr-only">{m.mine ? "Vos:" : "Tu contacto:"}</span>
            <span className="break-words whitespace-pre-wrap">{m.body}</span>
            <span className="text-[11px] opacity-70">{time(m.at)}</span>
          </li>
        ))}
        <div ref={end} />
      </ol>

      <form
        className="sticky bottom-0 mt-4 flex flex-col gap-2 bg-denim pt-2 pb-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const ok = await run(async () => {
            await send({ groupId, side, body: text });
            return true;
          });
          if (ok) setText("");
        }}
      >
        <ErrorText>{error}</ErrorText>
        <div className="flex items-end gap-2">
          <label className="sr-only" htmlFor="msg">
            Mensaje
          </label>
          <textarea
            id="msg"
            rows={1}
            value={text}
            maxLength={500}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder="Escribí un mensaje"
            className="max-h-32 min-h-12 flex-1 resize-none rounded-3xl bg-white px-4 py-3 text-ink outline-none focus:ring-4 focus:ring-pink"
          />
          <button
            type="submit"
            aria-label="Mandar"
            disabled={pending || !text.trim()}
            className="grid size-12 shrink-0 place-items-center rounded-full bg-pink text-pink-ink disabled:opacity-50"
          >
            <Icon.arrow />
          </button>
        </div>
      </form>
    </Screen>
  );
}
