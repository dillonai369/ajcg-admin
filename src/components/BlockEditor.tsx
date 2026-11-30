"use client";

import { useState } from "react";
import {
  AlignLeft,
  Heading2,
  Image as ImageIcon,
  Grid3x3,
  Quote,
  List,
  Video,
  Minus,
  Square,
  GripVertical,
  Copy,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { PostBlock, PostBlockType } from "@/lib/types";
import { uploadImage } from "@/lib/client-upload";
import AutoGrowTextarea from "@/components/ui/AutoGrowTextarea";

function genId() {
  return Math.random().toString(36).slice(2, 10);
}

function blockLabel(type: PostBlockType): string {
  switch (type) {
    case "paragraph": return "Paragraph";
    case "heading": return "Heading 2";
    case "image": return "Image with caption";
    case "gallery": return "Photo gallery";
    case "quote": return "Quote";
    case "list": return "Bulleted list";
    case "video": return "Video embed";
    case "divider": return "Divider";
    case "cta": return "CTA button";
  }
}

function BlockIcon({ type }: { type: PostBlockType }) {
  const cls = "w-3 h-3";
  switch (type) {
    case "paragraph": return <AlignLeft className={cls} />;
    case "heading": return <Heading2 className={cls} />;
    case "image": return <ImageIcon className={cls} />;
    case "gallery": return <Grid3x3 className={cls} />;
    case "quote": return <Quote className={cls} />;
    case "list": return <List className={cls} />;
    case "video": return <Video className={cls} />;
    case "divider": return <Minus className={cls} />;
    case "cta": return <Square className={cls} />;
  }
}

const ADD_BUTTONS: { type: PostBlockType; label: string; Icon: typeof AlignLeft }[] = [
  { type: "paragraph", label: "Paragraph", Icon: AlignLeft },
  { type: "heading", label: "Heading", Icon: Heading2 },
  { type: "image", label: "Image", Icon: ImageIcon },
  { type: "gallery", label: "Gallery", Icon: Grid3x3 },
  { type: "quote", label: "Quote", Icon: Quote },
  { type: "list", label: "List", Icon: List },
  { type: "video", label: "Video embed", Icon: Video },
  { type: "divider", label: "Divider", Icon: Minus },
  { type: "cta", label: "CTA button", Icon: Square },
];

export default function BlockEditor({
  blocks,
  onChange,
}: {
  blocks: PostBlock[];
  onChange: (next: PostBlock[]) => void;
}) {
  function add(type: PostBlockType) {
    onChange([...blocks, { id: genId(), type, text: "", caption: "", attribution: "", images: [] }]);
  }
  function update(id: string, patch: Partial<PostBlock>) {
    onChange(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  }
  function remove(id: string) {
    onChange(blocks.filter((b) => b.id !== id));
  }
  // Photo uploads for image + gallery blocks. These blocks used to accept a
  // pasted URL only (image) or nothing at all (gallery showed three empty
  // tiles with no way to fill them), so they were effectively unusable.
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<{ id: string; message: string } | null>(null);

  async function uploadInto(block: PostBlock, files: FileList | null) {
    const picked = Array.from(files ?? []);
    if (!picked.length) return;
    setUploadingId(block.id);
    setUploadError(null);
    const urls: string[] = [];
    const failed: string[] = [];
    for (const file of picked) {
      try {
        urls.push(await uploadImage(file, "blog-images"));
      } catch (err) {
        failed.push(`${file.name}: ${(err as Error).message}`);
      }
    }
    if (urls.length) {
      if (block.type === "gallery") update(block.id, { images: [...(block.images ?? []).filter(Boolean), ...urls] });
      else update(block.id, { url: urls[0] });
    }
    if (failed.length) setUploadError({ id: block.id, message: failed.join(" ") });
    setUploadingId(null);
  }

  function duplicate(id: string) {
    const idx = blocks.findIndex((b) => b.id === id);
    if (idx === -1) return;
    const copy = { ...blocks[idx], id: genId() };
    const next = [...blocks];
    next.splice(idx + 1, 0, copy);
    onChange(next);
  }

  return (
    <div>
      <div className="space-y-3 ml-7">
        {blocks.map((b) => (
          <div key={b.id} className="block-editor-block">
            <div className="flex items-center justify-between mb-2 text-xs text-slate-500">
              <span className="flex items-center gap-1">
                <BlockIcon type={b.type} /> {blockLabel(b.type)}
              </span>
              <div className="flex gap-1">
                <button type="button" onClick={() => duplicate(b.id)} className="btn-ghost p-1 rounded">
                  <Copy className="w-3 h-3" />
                </button>
                <button type="button" onClick={() => remove(b.id)} className="btn-ghost p-1 rounded">
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>

            {b.type === "paragraph" ? (
              <AutoGrowTextarea
                className="w-full text-sm leading-relaxed focus:outline-none"
                rows={3}
                value={b.text ?? ""}
                onChange={(e) => update(b.id, { text: e.target.value })}
                placeholder="Write a paragraph…"
              />
            ) : null}

            {b.type === "heading" ? (
              <input
                className="w-full text-xl font-semibold focus:outline-none"
                value={b.text ?? ""}
                onChange={(e) => update(b.id, { text: e.target.value })}
                placeholder="Heading text…"
              />
            ) : null}

            {b.type === "image" ? (
              <div>
                <div className="flex gap-2 mb-2">
                  <input
                    className="field-input"
                    value={b.url ?? ""}
                    onChange={(e) => update(b.id, { url: e.target.value })}
                    placeholder="Upload a photo, or paste an image URL…"
                  />
                  <label className="text-xs border border-slate-200 rounded-lg px-3 flex items-center gap-1.5 cursor-pointer hover:bg-slate-50 whitespace-nowrap">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingId === b.id}
                      onChange={(e) => {
                        void uploadInto(b, e.target.files);
                        e.target.value = "";
                      }}
                    />
                    <Upload className="w-3.5 h-3.5" /> {uploadingId === b.id ? "Uploading…" : "Upload"}
                  </label>
                </div>
                {uploadError?.id === b.id ? <div className="text-xs text-red-600 mb-2">{uploadError.message}</div> : null}
                {b.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={b.url} alt="" className="rounded-lg mb-2 w-full max-h-72 object-cover" />
                ) : (
                  <div className="photo-thumb mb-2" style={{ aspectRatio: "16/9" }} />
                )}
                <input
                  className="w-full text-xs italic text-slate-500 focus:outline-none"
                  placeholder="Image caption…"
                  value={b.caption ?? ""}
                  onChange={(e) => update(b.id, { caption: e.target.value })}
                />
              </div>
            ) : null}

            {b.type === "gallery" ? (
              <div>
                <div className="grid grid-cols-3 gap-2">
                  {(b.images ?? []).filter(Boolean).map((src, i) => (
                    <div key={`${src}-${i}`} className="photo-thumb">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt="" />
                      <button
                        type="button"
                        onClick={() => update(b.id, { images: (b.images ?? []).filter((_, idx) => idx !== i) })}
                        title="Remove photo"
                        aria-label="Remove photo"
                        className="absolute top-1 right-1 bg-black/60 hover:bg-black/80 text-white p-1 rounded z-10"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  <label className="photo-thumb !bg-none border-2 border-dashed border-slate-300 flex flex-col items-center justify-center gap-1 text-xs text-slate-500 cursor-pointer hover:bg-slate-50" style={{ background: "white" }}>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      disabled={uploadingId === b.id}
                      onChange={(e) => {
                        void uploadInto(b, e.target.files);
                        e.target.value = "";
                      }}
                    />
                    <Upload className="w-4 h-4" />
                    {uploadingId === b.id ? "Uploading…" : "Add photos"}
                  </label>
                </div>
                {uploadError?.id === b.id ? <div className="text-xs text-red-600 mt-2">{uploadError.message}</div> : null}
              </div>
            ) : null}

            {b.type === "quote" ? (
              <div className="border-l-4 border-amber-400 pl-3">
                <AutoGrowTextarea
                  className="w-full text-base italic focus:outline-none"
                  rows={2}
                  value={b.text ?? ""}
                  onChange={(e) => update(b.id, { text: e.target.value })}
                  placeholder="Quote text…"
                />
                <input
                  className="w-full text-xs text-slate-500 mt-1 focus:outline-none"
                  placeholder="— Attribution"
                  value={b.attribution ?? ""}
                  onChange={(e) => update(b.id, { attribution: e.target.value })}
                />
              </div>
            ) : null}

            {b.type === "list" ? (
              <AutoGrowTextarea
                className="w-full text-sm focus:outline-none"
                rows={4}
                value={b.text ?? ""}
                onChange={(e) => update(b.id, { text: e.target.value })}
                placeholder="• One item per line"
              />
            ) : null}

            {b.type === "video" ? (
              <input
                className="field-input"
                placeholder="YouTube or Vimeo URL…"
                value={b.url ?? ""}
                onChange={(e) => update(b.id, { url: e.target.value })}
              />
            ) : null}

            {b.type === "divider" ? <hr className="border-slate-200" /> : null}

            {b.type === "cta" ? (
              <div className="grid grid-cols-2 gap-2">
                <input
                  className="field-input"
                  placeholder="Button label"
                  value={b.text ?? ""}
                  onChange={(e) => update(b.id, { text: e.target.value })}
                />
                <input
                  className="field-input"
                  placeholder="Link URL"
                  value={b.url ?? ""}
                  onChange={(e) => update(b.id, { url: e.target.value })}
                />
              </div>
            ) : null}
          </div>
        ))}
      </div>

      <div className="mt-6">
        <div className="grid grid-cols-3 gap-2">
          {ADD_BUTTONS.map(({ type, label, Icon }) => (
            <button
              type="button"
              key={type}
              onClick={() => add(type)}
              className="add-block-btn"
            >
              <Icon className="w-3.5 h-3.5" /> {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
