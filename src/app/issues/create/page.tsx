"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPicker } from "@/components/MapPicker";
import { ImageUpload } from "@/components/ImageUpload";
import { UserTagInput } from "@/components/UserTagInput";
import {
  ArrowLeft,
  Send,
  MapPin,
  Tag,
  Image as ImageIcon,
  FileText,
  Layers,
} from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";
import type { Category } from "@prisma/client";

const categories: { value: Category; label: string; icon: string; desc: string }[] = [
  { value: "ROAD", label: "Road", icon: "🛣️", desc: "Potholes, broken roads, traffic issues" },
  { value: "GARBAGE", label: "Garbage", icon: "🗑️", desc: "Waste, dumping, cleanliness" },
  { value: "WATER", label: "Water", icon: "💧", desc: "Supply, drainage, flooding" },
  { value: "ELECTRICITY", label: "Electricity", icon: "⚡", desc: "Power outage, wiring, streetlights" },
  { value: "SAFETY", label: "Safety", icon: "🛡️", desc: "Crime, unsafe areas, hazards" },
  { value: "OTHER", label: "Other", icon: "📌", desc: "Other community issues" },
];

interface TaggedUser {
  id: string;
  name: string;
  username: string;
  profileImage: string | null;
}

export default function CreateIssuePage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<Category | "">("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [address, setAddress] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [taggedUsers, setTaggedUsers] = useState<TaggedUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLocationChange = (lat: number, lng: number, addr?: string) => {
    setLatitude(lat);
    setLongitude(lng);
    if (addr) setAddress(addr);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!category) {
      setError("Please select a category");
      return;
    }
    if (!latitude || !longitude) {
      setError("Please select a location on the map");
      return;
    }
    if (title.length < 5) {
      setError("Title must be at least 5 characters");
      return;
    }
    if (description.length < 10) {
      setError("Description must be at least 10 characters");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/issues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          category,
          latitude,
          longitude,
          address,
          imageUrl,
          taggedUserIds: taggedUsers.map((u) => u.id),
        }),
      });

      const data = await res.json();

      if (data.success) {
        toast.success("Issue reported successfully!");
        router.push(`/issues/${data.data.id}`);
      } else {
        setError(data.error || "Failed to create issue");
      }
    } catch {
      setError("Failed to create issue. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] py-8">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors mb-8"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to feed
        </Link>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">
            Report an Issue
          </h1>
          <p className="text-slate-400">
            Help your community by reporting social issues around you
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-sm text-red-400">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Title */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-300">
              <FileText className="h-4 w-4 text-teal-400" />
              Issue Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Garbage problem near city park"
              required
              className="w-full px-4 py-3 rounded-xl bg-slate-800/50 border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-500/50 focus:ring-1 focus:ring-teal-500/25 transition-all text-lg"
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-300">
              <FileText className="h-4 w-4 text-teal-400" />
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the issue in detail. What is the problem? How long has it been there? Who is affected?"
              required
              rows={5}
              className="w-full px-4 py-3 rounded-xl bg-slate-800/50 border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-500/50 focus:ring-1 focus:ring-teal-500/25 transition-all resize-none"
            />
          </div>

          {/* Category */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-300">
              <Layers className="h-4 w-4 text-teal-400" />
              Category
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {categories.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategory(cat.value)}
                  className={`flex flex-col items-start p-4 rounded-xl border text-left transition-all ${
                    category === cat.value
                      ? "bg-teal-500/10 border-teal-500/30 ring-1 ring-teal-500/25"
                      : "bg-slate-800/30 border-white/10 hover:border-white/20 hover:bg-slate-800/50"
                  }`}
                >
                  <span className="text-2xl mb-2">{cat.icon}</span>
                  <span
                    className={`text-sm font-medium ${
                      category === cat.value ? "text-teal-400" : "text-white"
                    }`}
                  >
                    {cat.label}
                  </span>
                  <span className="text-xs text-slate-500 mt-0.5">
                    {cat.desc}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Location */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-300">
              <MapPin className="h-4 w-4 text-teal-400" />
              Location
              <span className="text-xs text-slate-500">
                (Click on the map to pin location)
              </span>
            </label>
            <MapPicker
              latitude={latitude}
              longitude={longitude}
              onLocationChange={handleLocationChange}
            />
          </div>

          {/* Image Upload */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-300">
              <ImageIcon className="h-4 w-4 text-teal-400" />
              Image
              <span className="text-xs text-slate-500">(optional)</span>
            </label>
            <ImageUpload imageUrl={imageUrl} onImageUploaded={setImageUrl} />
          </div>

          {/* Tag Users */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-300">
              <Tag className="h-4 w-4 text-teal-400" />
              Tag Users
              <span className="text-xs text-slate-500">(optional)</span>
            </label>
            <UserTagInput
              taggedUsers={taggedUsers}
              onTagsChange={setTaggedUsers}
            />
          </div>

          {/* Submit */}
          <div className="pt-4 border-t border-white/10">
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-4 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 text-white font-semibold text-lg hover:from-teal-400 hover:to-emerald-400 transition-all shadow-lg shadow-teal-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <span className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="h-5 w-5" />
                  Submit Report
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
