import { motion } from "motion/react";
import { Loader2, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

const phrasing = [
  "Pesando as opções...",
  "Consultando o universo...",
  "Construindo a matriz comparativa...",
  "Analisando pontos fortes e fracos...",
  "Desempatando...",
];

export function LoadingScreen() {
  const [phraseIndex, setPhraseIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setPhraseIndex((prev) => (prev + 1) % phrasing.length);
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center h-full w-full py-20 px-4">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.4 }}
        className="relative flex items-center justify-center"
      >
        <div className="absolute inset-0 rounded-full bg-blue-100 blur-xl opacity-50 animate-pulse"></div>
        <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-lg relative z-10 border border-slate-100">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        </div>
        <Sparkles className="absolute -top-2 -right-2 w-6 h-6 text-amber-400 z-20 animate-bounce" />
      </motion.div>
      
      <div className="mt-8 h-12 flex items-center justify-center overflow-hidden">
        <motion.p
          key={phraseIndex}
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -20, opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="text-lg font-medium text-slate-600"
        >
          {phrasing[phraseIndex]}
        </motion.p>
      </div>
    </div>
  );
}
