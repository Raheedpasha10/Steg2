'use client'

import { motion } from 'framer-motion'
import { Sparkles, TrendingUp } from 'lucide-react'

export default function AIRecommendation({ recommendation, onSelect }) {
  if (!recommendation) return null

  const { technique, confidence, reasoning, rank } = recommendation
  
  const displayName = technique
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 25 }}
      className="relative p-6 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 text-white overflow-hidden"
    >
      {/* Animated background glow */}
      <motion.div
        animate={{
          opacity: [0.3, 0.6, 0.3],
          scale: [1, 1.1, 1],
        }}
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: 'easeInOut'
        }}
        className="absolute inset-0 bg-gradient-to-br from-blue-400 to-purple-500 blur-xl"
      />
      
      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="w-5 h-5" />
          <span className="text-sm font-semibold uppercase tracking-wide">
            AI Recommendation {rank && `#${rank}`}
          </span>
        </div>
        
        <h3 className="text-2xl font-bold mb-2">{displayName}</h3>
        
        {confidence && (
          <div className="flex items-center gap-2 mb-3">
            <div className="flex-1 h-2 bg-white/20 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${confidence * 100}%` }}
                transition={{ duration: 1, ease: 'easeOut' }}
                className="h-full bg-white rounded-full"
              />
            </div>
            <span className="text-sm font-semibold">
              {Math.round(confidence * 100)}%
            </span>
          </div>
        )}
        
        <p className="text-sm text-white/90 mb-4">{reasoning}</p>
        
        {onSelect && (
          <motion.button
            onClick={() => onSelect(technique)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-2 px-4 py-2 bg-white text-blue-600 rounded-lg font-semibold"
          >
            <TrendingUp className="w-4 h-4" />
            Use This Technique
          </motion.button>
        )}
      </div>
    </motion.div>
  )
}