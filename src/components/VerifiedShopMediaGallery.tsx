"use client";

import React, { useEffect, useState } from "react";
import { Camera, CheckCircle2 } from "lucide-react";
import { useApp } from "@/components/AppContext";

interface VerifiedMediaItem {
  id: string;
  title_en: string;
  title_hi: string;
  title_kn: string;
  media_type: "photo" | "video";
  url: string;
  is_owner_verified: boolean;
}

export function VerifiedShopMediaGallery({
  title,
  emptyNotice,
}: {
  title: string;
  emptyNotice: string;
}) {
  const { language } = useApp();
  const [items, setItems] = useState<VerifiedMediaItem[]>([]);

  useEffect(() => {
    fetch("/api/admin/shop-media")
      .then((r) => (r.ok ? r.json() : { media: [] }))
      .then((d) => setItems(Array.isArray(d.media) ? d.media : []))
      .catch(() => setItems([]));
  }, []);

  const getTitle = (item: VerifiedMediaItem) => {
    if (language === "hi-IN") return item.title_hi || item.title_en;
    if (language === "kn-IN") return item.title_kn || item.title_en;
    return item.title_en;
  };

  return (
    <section
      data-testid="verified-shop-gallery"
      className="rounded-2xl border border-[#C9DFEE] bg-white p-6"
    >
      <div className="flex items-center gap-2 text-[#0B3D7A]">
        <Camera className="h-5 w-5 text-[#1256A4]" aria-hidden="true" />
        <h2 className="text-xl font-extrabold">{title}</h2>
      </div>

      {items.length === 0 ? (
        <p className="mt-2 text-sm text-[#425466]">{emptyNotice}</p>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <figure
              key={item.id}
              data-testid={`shop-media-item-${item.id}`}
              className="overflow-hidden rounded-xl border border-[#C9DFEE] bg-[#F8FBFF]"
            >
              {item.media_type === "video" ? (
                <video
                  src={item.url}
                  controls
                  playsInline
                  preload="metadata"
                  className="aspect-video w-full bg-black object-cover"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.url}
                  alt={getTitle(item)}
                  className="aspect-video w-full object-cover"
                />
              )}
              <figcaption className="flex items-center justify-between gap-2 px-3 py-2 text-xs font-bold text-[#0B3D7A]">
                <span>{getTitle(item)}</span>
                <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-900">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  Verified
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </section>
  );
}
