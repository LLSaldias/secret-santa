"use client";

import { useMutation } from "convex/react";
import { useRef, useState } from "react";
import { api } from "../../convex/_generated/api";
import { Icon, errorMessage } from "./ui";

const SIZE = 512;

/** Center-crops to a square and shrinks to 512px JPEG, so uploads are small and sharp. */
async function toSquareJpeg(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.min(SIZE, side);
  canvas
    .getContext("2d")!
    .drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      canvas.width,
      canvas.height,
    );
  bitmap.close();
  return await new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("No se pudo leer la foto."))),
      "image/jpeg",
      0.85,
    ),
  );
}

/** Camera button over your own tile: pick a photo, or go back to the Google one. */
export function PhotoButton({ hasOwnPhoto }: { hasOwnPhoto: boolean }) {
  const generateUrl = useMutation(api.users.generatePhotoUploadUrl);
  const setPhoto = useMutation(api.users.setPhoto);
  const removePhoto = useMutation(api.users.removePhoto);
  const input = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<{
    busy: boolean;
    error?: string;
    menu: boolean;
  }>({ busy: false, menu: false });

  async function upload(file: File) {
    setState({ busy: true, menu: false });
    try {
      if (!file.type.startsWith("image/")) throw new Error("Elegí una imagen.");
      const blob = await toSquareJpeg(file);
      const res = await fetch(await generateUrl(), {
        method: "POST",
        headers: { "Content-Type": "image/jpeg" },
        body: blob,
      });
      if (!res.ok) throw new Error("No se pudo subir la foto. Probá de nuevo.");
      const { storageId } = await res.json();
      await setPhoto({ storageId });
      setState({ busy: false, menu: false });
    } catch (e) {
      setState({ busy: false, menu: false, error: errorMessage(e) });
    } finally {
      if (input.current) input.current.value = "";
    }
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
      />
      <button
        type="button"
        aria-label="Cambiar mi foto"
        disabled={state.busy}
        onClick={() =>
          hasOwnPhoto
            ? setState((s) => ({ ...s, menu: !s.menu }))
            : input.current?.click()
        }
        className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-white/90 text-ink shadow disabled:opacity-60"
      >
        {state.busy ? (
          <span className="text-xs">…</span>
        ) : (
          <Icon.camera size={16} />
        )}
      </button>
      {state.menu && (
        <div className="absolute top-11 right-2 z-10 flex flex-col overflow-hidden rounded-2xl bg-white text-sm text-ink shadow-lg">
          <button
            type="button"
            className="px-4 py-2 text-left"
            onClick={() => input.current?.click()}
          >
            Elegir otra foto
          </button>
          <button
            type="button"
            className="px-4 py-2 text-left"
            onClick={async () => {
              setState({ busy: true, menu: false });
              await removePhoto().catch(() => {});
              setState({ busy: false, menu: false });
            }}
          >
            Usar la de Google
          </button>
        </div>
      )}
      {state.error && (
        <p
          role="alert"
          className="px-2 pb-1 text-xs font-medium text-[#B8336A]"
        >
          {state.error}
        </p>
      )}
    </>
  );
}
