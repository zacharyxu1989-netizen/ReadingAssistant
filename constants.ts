import { ReadingStatus } from "./types";
import { Book, Clock, CheckCircle, Archive } from "lucide-react";

export const STATUS_CONFIG: Record<ReadingStatus, { label: string; icon: any; color: string }> = {
  toread: { label: 'To Read', icon: Book, color: 'text-slate-500' },
  reading: { label: 'Reading', icon: Clock, color: 'text-amber-500' },
  read: { label: 'Finished', icon: CheckCircle, color: 'text-emerald-500' },
  abandoned: { label: 'Abandoned', icon: Archive, color: 'text-red-400' },
};

export const GRADIENTS = [
  "from-rose-100 to-teal-100",
  "from-blue-100 to-indigo-100",
  "from-amber-100 to-orange-100",
  "from-emerald-100 to-cyan-100",
  "from-violet-100 to-fuchsia-100",
  "from-slate-100 to-zinc-200",
];

export const getRandomGradient = () => {
  return GRADIENTS[Math.floor(Math.random() * GRADIENTS.length)];
};
