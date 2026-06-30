"use client";

import { useState, useEffect, useRef } from "react";
import { AtSign, X } from "lucide-react";
import { getInitials } from "@/utils/helpers";

interface TaggedUser {
  id: string;
  name: string;
  username: string;
  profileImage: string | null;
}

interface UserTagInputProps {
  taggedUsers: TaggedUser[];
  onTagsChange: (users: TaggedUser[]) => void;
}

export function UserTagInput({ taggedUsers, onTagsChange }: UserTagInputProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<TaggedUser[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const searchUsers = async () => {
      if (query.length < 1) {
        setResults([]);
        setShowDropdown(false);
        return;
      }

      setLoading(true);
      try {
        const res = await fetch(
          `/api/users/search?q=${encodeURIComponent(query)}`
        );
        const data = await res.json();
        if (data.success) {
          // Filter out already tagged users
          const filtered = data.data.filter(
            (u: TaggedUser) => !taggedUsers.some((t) => t.id === u.id)
          );
          setResults(filtered);
          setShowDropdown(filtered.length > 0);
        }
      } catch {
        // Fail silently
      } finally {
        setLoading(false);
      }
    };

    const timeout = setTimeout(searchUsers, 300);
    return () => clearTimeout(timeout);
  }, [query, taggedUsers]);

  const addUser = (user: TaggedUser) => {
    onTagsChange([...taggedUsers, user]);
    setQuery("");
    setShowDropdown(false);
    inputRef.current?.focus();
  };

  const removeUser = (userId: string) => {
    onTagsChange(taggedUsers.filter((u) => u.id !== userId));
  };

  return (
    <div className="space-y-2">
      {/* Tagged Users */}
      {taggedUsers.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {taggedUsers.map((user) => (
            <span
              key={user.id}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-500/10 border border-teal-500/20 text-sm text-teal-300"
            >
              <AtSign className="h-3 w-3" />
              {user.username}
              <button
                onClick={() => removeUser(user.id)}
                className="ml-1 p-0.5 rounded hover:bg-teal-500/20 transition-colors"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Search Input */}
      <div className="relative" ref={dropdownRef}>
        <AtSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tag a user..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-800/50 border border-white/10 text-white text-sm placeholder:text-slate-500 focus:outline-none focus:border-teal-500/50 focus:ring-1 focus:ring-teal-500/25 transition-all"
        />

        {/* Dropdown */}
        {showDropdown && (
          <div className="absolute top-full mt-2 w-full rounded-xl border border-white/10 bg-slate-800/95 backdrop-blur-xl shadow-2xl py-2 z-50 max-h-48 overflow-y-auto">
            {results.map((user) => (
              <button
                key={user.id}
                onClick={() => addUser(user)}
                className="flex items-center gap-3 w-full px-4 py-2.5 hover:bg-white/5 transition-colors"
              >
                {user.profileImage ? (
                  <img
                    src={user.profileImage}
                    alt={user.name}
                    className="h-7 w-7 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-teal-400 to-emerald-500 text-[10px] font-bold text-white">
                    {getInitials(user.name)}
                  </div>
                )}
                <div className="text-left">
                  <p className="text-sm font-medium text-white">
                    {user.name}
                  </p>
                  <p className="text-xs text-slate-400">@{user.username}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
