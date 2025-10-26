'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { Lock, EyeOff, ArrowLeft, Loader2, Sparkles, Check } from 'lucide-react'
import toast from 'react-hot-toast'
import { getUser, getSession } from '@/lib/supabase'
import { aiDetect } from '@/lib/ai-detection'
import { notify } from '@/lib/toast'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import TechniqueCard from '@/components/TechniqueCard'
import AIRecommendation from '@/components/AIRecommendation'
import LoadingSkeleton from '@/components/LoadingSkeleton'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'

export default function DecodePage() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  
  // Form state
  const [encodedText, setEncodedText] = useState('')
  const [selectedTechnique, setSelectedTechnique] = useState('zero-width')
  const [decodedMessage, setDecodedMessage] = useState('')
  
  // AI state
  const [aiDetection, setAiDetection] = useState(null)
  const [loadingDetection, setLoadingDetection] = useState(false)
  const [decoding, setDecoding] = useState(false)
  const [autoDetected, setAutoDetected] = useState(false)

  useEffect(() => {
    checkAuth()
  }, [])

  useEffect(() => {
    if (encodedText && encodedText.length > 10) {
      detectTechnique()
    }
  }, [encodedText])

  const checkAuth = async () => {
    const currentUser = await getUser()
    if (!currentUser) {
      router.push('/login')
      return
    }
    setUser(currentUser)
    setLoading(false)
  }

  const detectTechnique = async () => {
    setLoadingDetection(true)
    setAiDetection(null)
    
    try {
      const result = await aiDetect(encodedText)
      
      if (result.success) {
        setAiDetection({
          technique: result.technique,
          confidence: result.confidence,
          reasoning: result.reasoning,
        })
        
        // Auto-select if high confidence
        if (result.confidence > 0.85) {
          setSelectedTechnique(result.technique)
          setAutoDetected(true)
          notify.success(`Detected: ${result.technique} (${Math.round(result.confidence * 100)}% confidence)`)
        } else {
          notify.success('Detection complete - please verify technique')
        }
      } else {
        notify.error('Could not detect technique. Please select manually.')
      }
    } catch (error) {
      console.error('Detection error:', error)
      notify.error('AI detection failed. Please select technique manually.')
    } finally {
      setLoadingDetection(false)
    }
  }

  const handleDecode = async () => {
    if (!encodedText || !selectedTechnique) {
      notify.error('Please provide encoded text and select a technique')
      return
    }
    
    const loadingToast = notify.loading('Decoding message...')
    setDecoding(true)
    setDecodedMessage('')
    
    try {
      const session = await getSession()
      const token = session?.access_token
      
      const response = await fetch('/api/decode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        body: JSON.stringify({
          encodedText,
          technique: selectedTechnique,
          options: {
            compressed: true,
          },
        }),
      })
      
      const result = await response.json()
      
      if (result.success) {
        setDecodedMessage(result.message)
        toast.dismiss(loadingToast)
        notify.success('Message decoded successfully!')
      } else {
        toast.dismiss(loadingToast)
        notify.error(result.error || 'Decoding failed - wrong technique or corrupted data')
      }
    } catch (error) {
      console.error('Decode error:', error)
      toast.dismiss(loadingToast)
      notify.error('Failed to decode message. Please try again.')
    } finally {
      setDecoding(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-950">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <Loader2 className="w-12 h-12 animate-spin text-green-500 mx-auto mb-4" />
          <p className="text-gray-400">Loading...</p>
        </motion.div>
      </div>
    )
  }

  return (
    <ErrorBoundary>
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-blue-900">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-lg bg-white/70 dark:bg-gray-900/70 border-b border-gray-200 dark:border-gray-800">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Button
              onClick={() => router.push('/dashboard')}
              variant="ghost"
              size="sm"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div className="flex items-center gap-2">
              <EyeOff className="w-8 h-8 text-green-600" />
              <span className="text-2xl font-bold gradient-text">Decode Message</span>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-12">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left Panel - Input */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-1 space-y-6"
          >
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
              <h3 className="text-xl font-bold mb-4">1. Paste Encoded Text</h3>
              
              <div>
                <Label htmlFor="encodedText" className="block mb-2">
                  Encoded Text <span className="text-sm text-gray-500">({encodedText.length} chars)</span>
                </Label>
                <Textarea
                  id="encodedText"
                  rows={12}
                  placeholder="Paste the text containing hidden message..." 
                  value={encodedText}
                  onChange={(e) => setEncodedText(e.target.value)}
                  className="w-full font-mono text-sm"
                />
              </div>
              
              {/* AI Detection Status */}
              {loadingDetection && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg"
                >
                  <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
                    <Sparkles className="w-5 h-5 animate-pulse" />
                    <span className="text-sm font-semibold">AI Analyzing...</span>
                  </div>
                </motion.div>
              )}
            </div>
          </motion.div>

          {/* Middle Panel - Detection & Technique Selection */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-1 space-y-6"
          >
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
              <h3 className="text-xl font-bold mb-4">2. AI Detection</h3>
              
              {/* AI Detection Result */}
              {loadingDetection ? (
                <div className="mb-6">
                  <LoadingSkeleton lines={4} />
                </div>
              ) : aiDetection ? (
                <div className="mb-6">
                  <AIRecommendation
                    recommendation={aiDetection}
                    onSelect={(technique) => {
                      setSelectedTechnique(technique)
                      setAutoDetected(true)
                    }}
                  />
                  {autoDetected && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="mt-3 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg text-green-700 dark:text-green-400 text-sm flex items-center gap-2"
                    >
                      <Check className="w-4 h-4" />
                      Auto-detected! Click decode below.
                    </motion.div>
                  )}
                </div>
              ) : encodedText.length > 10 ? (
                <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg text-center text-gray-500">
                  <Sparkles className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">AI analysis will appear here</p>
                </div>
              ) : (
                <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg text-center text-gray-500">
                  <p className="text-sm">Paste text to start AI detection</p>
                </div>
              )}
              
              {/* Manual Technique Selection */}
              <div className="space-y-3">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">Or choose manually:</p>
                {[
                  'zero-width',
                  'whitespace', 
                  'homoglyph',
                  'unicode-normalization',
                  'synonym',
                  'frequency',
                  'punctuation',
                  'invisible-ink'
                ].map((technique) => (
                  <TechniqueCard
                    key={technique}
                    technique={technique}
                    selected={selectedTechnique === technique}
                    onClick={() => {
                      setSelectedTechnique(technique)
                      setAutoDetected(false)
                    }}
                    detectability="Low"
                  />
                ))}
              </div>
            </div>
          </motion.div>

          {/* Right Panel - Output */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-1 space-y-6"
          >
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
              <h3 className="text-xl font-bold mb-4">3. Decoded Message</h3>
              
              {/* Decode Button */}
              <Button
                onClick={handleDecode}
                disabled={!encodedText || !selectedTechnique || decoding}
                className="w-full mb-4"
                size="lg"
              >
                {decoding ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Decoding...
                  </>
                ) : (
                  <>
                    <EyeOff className="mr-2 h-4 w-4" />
                    Decode Message
                  </>
                )}
              </Button>
              
              {/* Decoded Message Output */}
              {decodedMessage ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  <Label className="block mb-2">Secret Message</Label>
                  <Textarea
                    rows={10}
                    value={decodedMessage}
                    readOnly
                    className="w-full mb-3 bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800"
                  />
                  
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg"
                  >
                    <div className="text-sm text-green-700 dark:text-green-400">
                      <div className="font-semibold mb-2">✅ Decoded Successfully!</div>
                      <div className="text-xs space-y-1">
                        <div>Technique: {selectedTechnique}</div>
                        <div>Message length: {decodedMessage.length} chars</div>
                        {autoDetected && <div>Method: AI Auto-Detection</div>}
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              ) : (
                <div className="text-center py-12 text-gray-400">
                  <EyeOff className="w-16 h-16 mx-auto mb-4 opacity-20" />
                  <p>Your decoded message will appear here</p>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
    </ErrorBoundary>
  )
}