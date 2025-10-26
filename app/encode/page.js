'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { Lock, Copy, Check, Loader2, ArrowLeft, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'
import { getUser, getSession } from '@/lib/supabase'
import { aiRecommend } from '@/lib/ai-detection'
import { notify } from '@/lib/toast'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import * as zeroWidth from '@/lib/stego/zero-width'
import * as whitespace from '@/lib/stego/whitespace'
import * as homoglyph from '@/lib/stego/homoglyph'
import * as unicodeNorm from '@/lib/stego/unicode-norm'
import * as synonym from '@/lib/stego/synonym'
import * as frequency from '@/lib/stego/frequency'
import * as punctuation from '@/lib/stego/punctuation'
import * as invisibleInk from '@/lib/stego/invisible-ink'
import TechniqueCard from '@/components/TechniqueCard'
import AIRecommendation from '@/components/AIRecommendation'
import LoadingSkeleton from '@/components/LoadingSkeleton'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'

const TECHNIQUES = {
  'zero-width': zeroWidth,
  'whitespace': whitespace,
  'homoglyph': homoglyph,
  'unicode-normalization': unicodeNorm,
  'synonym': synonym,
  'frequency': frequency,
  'punctuation': punctuation,
  'invisible-ink': invisibleInk,
}

export default function EncodePage() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  
  // Form state
  const [coverText, setCoverText] = useState('')
  const [secretMessage, setSecretMessage] = useState('')
  const [selectedTechnique, setSelectedTechnique] = useState('zero-width')
  const [encodedText, setEncodedText] = useState('')
  const [copied, setCopied] = useState(false)
  
  // AI state
  const [aiRecommendation, setAiRecommendation] = useState(null)
  const [loadingRecommendation, setLoadingRecommendation] = useState(false)
  const [encoding, setEncoding] = useState(false)
  
  // Capacity info
  const [capacities, setCapacities] = useState({})

  useEffect(() => {
    checkAuth()
  }, [])

  useEffect(() => {
    if (coverText) {
      calculateCapacities()
    }
  }, [coverText])

  useEffect(() => {
    if (coverText && secretMessage) {
      getRecommendation()
    }
  }, [coverText, secretMessage])

  const checkAuth = async () => {
    // TEMPORARILY DISABLED FOR TESTING - RE-ENABLE AFTER FIXING
    // const currentUser = await getUser()
    // if (!currentUser) {
    //   router.push('/login')
    //   return
    // }
    // setUser(currentUser)
    setUser({ id: 'test-user', email: 'test@test.com' }) // Mock user for testing
    setLoading(false)
  }

  const calculateCapacities = () => {
    const caps = {}
    Object.entries(TECHNIQUES).forEach(([name, technique]) => {
      caps[name] = technique.getCapacity(coverText)
    })
    setCapacities(caps)
  }

  const getRecommendation = async () => {
    if (coverText.length < 10 || secretMessage.length === 0) return
    
    setLoadingRecommendation(true)
    try {
      const capacitiesArray = Object.entries(TECHNIQUES).map(([name, technique]) => ({
        technique: name,
        capacity: technique.getCapacity(coverText),
        required: secretMessage.length,
      }))
      
      const result = await aiRecommend(coverText, secretMessage, capacitiesArray)
      
      if (result.success && result.recommendations && result.recommendations.length > 0) {
        setAiRecommendation({
          ...result.recommendations[0],
          confidence: result.recommendations[0].score / 100,
        })
        // Auto-select recommended technique
        setSelectedTechnique(result.recommendations[0].technique)
        notify.success('AI recommendation ready!')
      } else {
        notify.error('Could not generate AI recommendation')
      }
    } catch (error) {
      console.error('Failed to get recommendation:', error)
      notify.error('AI recommendation failed. Please select manually.')
    } finally {
      setLoadingRecommendation(false)
    }
  }

  const handleEncode = async () => {
    if (!coverText || !secretMessage || !selectedTechnique) {
      notify.error('Please fill in all fields')
      return
    }
    
    const loadingToast = notify.loading('Encoding your message...')
    setEncoding(true)
    setEncodedText('')
    
    try {
      const session = await getSession()
      const token = session?.access_token
      
      const response = await fetch('/api/encode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        body: JSON.stringify({
          coverText,
          secretMessage,
          technique: selectedTechnique,
          options: {
            compress: true,
          },
        }),
      })
      
      const result = await response.json()
      
      if (result.success) {
        setEncodedText(result.encodedText)
        toast.dismiss(loadingToast)
        notify.success('Message encoded successfully!')
      } else {
        toast.dismiss(loadingToast)
        notify.error(result.error || 'Encoding failed')
      }
    } catch (error) {
      console.error('Encode error:', error)
      toast.dismiss(loadingToast)
      notify.error('Failed to encode message. Please try again.')
    } finally {
      setEncoding(false)
    }
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(encodedText)
    setCopied(true)
    notify.success('Copied to clipboard!')
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-950">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <Loader2 className="w-12 h-12 animate-spin text-blue-500 mx-auto mb-4" />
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
              <Lock className="w-8 h-8 text-blue-600" />
              <span className="text-2xl font-bold gradient-text">Encode Message</span>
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
              <h3 className="text-xl font-bold mb-4">1. Input Text</h3>
              
              {/* Cover Text */}
              <div className="mb-6">
                <Label htmlFor="coverText" className="block mb-2">
                  Cover Text <span className="text-sm text-gray-500">({coverText.length} chars)</span>
                </Label>
                <Textarea
                  id="coverText"
                  rows={6}
                  placeholder="Enter the text where you want to hide your message..."
                  value={coverText}
                  onChange={(e) => setCoverText(e.target.value)}
                  className="w-full"
                />
              </div>
              
              {/* Secret Message */}
              <div>
                <Label htmlFor="secretMessage" className="block mb-2">
                  Secret Message <span className="text-sm text-gray-500">({secretMessage.length} chars)</span>
                </Label>
                <Textarea
                  id="secretMessage"
                  rows={4}
                  placeholder="Enter your secret message..."
                  value={secretMessage}
                  onChange={(e) => setSecretMessage(e.target.value)}
                  className="w-full"
                />
              </div>
              
              {/* Capacity Warning */}
              {selectedTechnique && capacities[selectedTechnique] !== undefined && secretMessage.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className={`mt-4 p-3 rounded-lg ${
                    secretMessage.length <= capacities[selectedTechnique]
                      ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400'
                      : secretMessage.length <= capacities[selectedTechnique] * 1.2
                      ? 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-400'
                      : 'bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-400'
                  }`}
                >
                  <div className="text-sm font-semibold mb-1">
                    {secretMessage.length <= capacities[selectedTechnique]
                      ? '✅ Capacity OK'
                      : '⚠️ Capacity Warning'}
                  </div>
                  <div className="text-xs">
                    {secretMessage.length} / {capacities[selectedTechnique]} bytes
                    {secretMessage.length > capacities[selectedTechnique] && 
                      ' - May not encode perfectly, but you can still try!'}
                  </div>
                  <div className="w-full h-2 bg-white/50 rounded-full overflow-hidden mt-2">
                    <div
                      className={`h-full transition-all ${
                        secretMessage.length <= capacities[selectedTechnique]
                          ? 'bg-green-500'
                          : secretMessage.length <= capacities[selectedTechnique] * 1.2
                          ? 'bg-yellow-500'
                          : 'bg-orange-500'
                      }`}
                      style={{
                        width: `${Math.min(100, (secretMessage.length / capacities[selectedTechnique]) * 100)}%`
                      }}
                    />
                  </div>
                </motion.div>
              )}
            </div>
          </motion.div>

          {/* Middle Panel - Technique Selection */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-1 space-y-6"
          >
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
              <h3 className="text-xl font-bold mb-4">2. Select Technique</h3>
              
              {/* AI Recommendation */}
              {loadingRecommendation ? (
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-3">
                    <Sparkles className="w-5 h-5 text-blue-500 animate-pulse" />
                    <span className="text-sm font-semibold">AI Analyzing...</span>
                  </div>
                  <LoadingSkeleton lines={3} />
                </div>
              ) : aiRecommendation ? (
                <div className="mb-6">
                  <AIRecommendation
                    recommendation={aiRecommendation}
                    onSelect={(technique) => setSelectedTechnique(technique)}
                  />
                </div>
              ) : null}
              
              {/* Manual Technique Selection */}
              <div className="space-y-3">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">Or choose manually:</p>
                {Object.keys(TECHNIQUES).map((technique) => (
                  <TechniqueCard
                    key={technique}
                    technique={technique}
                    selected={selectedTechnique === technique}
                    onClick={() => setSelectedTechnique(technique)}
                    capacity={capacities[technique]}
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
              <h3 className="text-xl font-bold mb-4">3. Encoded Result</h3>
              
              {/* Encode Button */}
              <Button
                onClick={handleEncode}
                disabled={!coverText || !secretMessage || !selectedTechnique || encoding}
                className="w-full mb-4"
                size="lg"
              >
                {encoding ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Encoding...
                  </>
                ) : (
                  <>
                    <Lock className="mr-2 h-4 w-4" />
                    Encode Message
                  </>
                )}
              </Button>
              
              {/* Encoded Text Output */}
              {encodedText ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  <Label className="block mb-2">Encoded Text</Label>
                  <Textarea
                    rows={10}
                    value={encodedText}
                    readOnly
                    className="w-full mb-3 font-mono text-sm"
                  />
                  
                  <Button
                    onClick={handleCopy}
                    variant="outline"
                    className="w-full"
                  >
                    {copied ? (
                      <>
                        <Check className="mr-2 h-4 w-4 text-green-500" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="mr-2 h-4 w-4" />
                        Copy to Clipboard
                      </>
                    )}
                  </Button>
                  
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="mt-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg"
                  >
                    <div className="text-sm text-green-700 dark:text-green-400">
                      <div className="font-semibold mb-2">Success!</div>
                      <div className="text-xs space-y-1">
                        <div>Technique: {selectedTechnique}</div>
                        <div>Message size: {secretMessage.length} bytes</div>
                        <div>Detection risk: Low</div>
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              ) : (
                <div className="text-center py-12 text-gray-400">
                  <Lock className="w-16 h-16 mx-auto mb-4 opacity-20" />
                  <p>Your encoded text will appear here</p>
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
