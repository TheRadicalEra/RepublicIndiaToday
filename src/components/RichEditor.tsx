"use client";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { uploadImage } from "./ImageUpload";
import { imageUrl } from "@/lib/format";

type Props = { name: string; initialHtml: string; allowImages?: boolean; minHeight?: string; onBusyChange?: (busy: boolean) => void };

const MAX_IMAGES_PER_PICK = 10;

export function RichEditor({ name, initialHtml, allowImages = false, minHeight = "18rem", onBusyChange }: Props) {
  const t = useTranslations("editor");
  const [html, setHtml] = useState(initialHtml);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        codeBlock: false,
        code: false,
        link: { openOnClick: false, autolink: true, protocols: ["http", "https", "mailto", "tel"] },
      }),
      Image.configure({ inline: false }),
    ],
    content: initialHtml,
    editorProps: {
      attributes: { class: "tiptap prose-news px-4 py-3", style: `min-height:${minHeight}` },
    },
    onUpdate: ({ editor }) => setHtml(editor.getHTML()),
  });

  async function onImage(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith("image/"));
    e.target.value = "";
    if (!files.length || !editor || !allowImages) return;
    const picked = files.slice(0, MAX_IMAGES_PER_PICK);
    const failed: string[] = [];
    onBusyChange?.(true);
    setProgress({ done: 0, total: picked.length });
    try {
      for (const [i, f] of picked.entries()) {
        try {
          const path = await uploadImage("article", f);
          editor.chain().focus().setImage({ src: imageUrl(path)!, alt: "" }).run();
        } catch (err) {
          failed.push(`${f.name}: ${(err as Error).message}`);
        }
        setProgress({ done: i + 1, total: picked.length });
      }
    } finally {
      setProgress(null);
      onBusyChange?.(false);
    }
    const notes = [
      ...(files.length > picked.length ? [t("tooManyImages", { max: MAX_IMAGES_PER_PICK })] : []),
      ...failed,
    ];
    if (notes.length) alert(notes.join("\n"));
  }

  return (
    <div className="overflow-clip rounded-xl border border-line bg-surface focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20">
      {editor && <Toolbar editor={editor} t={t} onImage={allowImages && !progress ? () => file.current?.click() : undefined} />}
      {progress && (
        <p role="status" className="flex items-center gap-2 border-b border-line bg-brand-soft px-4 py-2 text-xs font-bold text-brand">
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
          {t("uploadingImages", { done: progress.done, total: progress.total })}
        </p>
      )}
      <EditorContent editor={editor} />
      <input type="hidden" name={name} value={html} />
      <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={onImage} tabIndex={-1} />
    </div>
  );
}

function Toolbar({ editor, t, onImage }: { editor: Editor; t: ReturnType<typeof useTranslations>; onImage?: () => void }) {
  const b = (label: string, active: boolean, run: () => void, content: React.ReactNode) => (
    <button type="button" key={label} title={label} aria-label={label} aria-pressed={active}
      onMouseDown={(e) => e.preventDefault()} onClick={run}
      className={`grid h-9 min-w-9 place-items-center rounded-lg px-2 text-sm font-bold transition ${active ? "bg-brand text-on-fill" : "text-ink hover:bg-surface-2"}`}>
      {content}
    </button>
  );
  const c = () => editor.chain().focus();
  return (
    <div className="no-scrollbar sticky top-[6.9rem] z-10 lg:top-16 flex gap-1 overflow-x-auto border-b border-line bg-surface-2 p-1.5">
      {b(t("bold"), editor.isActive("bold"), () => c().toggleBold().run(), "B")}
      {b(t("italic"), editor.isActive("italic"), () => c().toggleItalic().run(), <em>I</em>)}
      {b(t("h2"), editor.isActive("heading", { level: 2 }), () => c().toggleHeading({ level: 2 }).run(), "H2")}
      {b(t("h3"), editor.isActive("heading", { level: 3 }), () => c().toggleHeading({ level: 3 }).run(), "H3")}
      {b(t("bullet"), editor.isActive("bulletList"), () => c().toggleBulletList().run(), "•≡")}
      {b(t("ordered"), editor.isActive("orderedList"), () => c().toggleOrderedList().run(), "1≡")}
      {b(t("quote"), editor.isActive("blockquote"), () => c().toggleBlockquote().run(), "❝")}
      {b(t("link"), editor.isActive("link"), () => {
        if (editor.isActive("link")) return c().unsetLink().run();
        const url = window.prompt(t("linkPrompt"), "https://");
        if (url && /^(https?:|mailto:|tel:)/.test(url)) c().extendMarkRange("link").setLink({ href: url }).run();
      }, "🔗")}
      {onImage && b(t("image"), false, onImage, "🖼")}
      <span className="mx-1 w-px bg-line" />
      {b(t("undo"), false, () => c().undo().run(), "↶")}
      {b(t("redo"), false, () => c().redo().run(), "↷")}
    </div>
  );
}
