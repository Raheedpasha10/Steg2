// Direct test of all 8 encoding techniques
import * as zeroWidth from './lib/stego/zero-width.js'
import * as whitespace from './lib/stego/whitespace.js'
import * as homoglyph from './lib/stego/homoglyph.js'
import * as unicodeNorm from './lib/stego/unicode-norm.js'
import * as synonym from './lib/stego/synonym.js'
import * as frequency from './lib/stego/frequency.js'
import * as punctuation from './lib/stego/punctuation.js'
import * as invisibleInk from './lib/stego/invisible-ink.js'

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

const coverText = 'This is a sample cover text with enough space for testing. It contains multiple sentences and good old punctuation marks!'
const secretMessage = 'Hello World!'

console.log('🧪 Testing all 8 steganography techniques...\n')

for (const [name, technique] of Object.entries(TECHNIQUES)) {
  console.log(`Testing: ${name}`)
  
  // Get capacity
  const capacity = technique.getCapacity(coverText)
  console.log(`  Capacity: ${capacity} bytes`)
  console.log(`  Message: ${secretMessage.length} bytes`)
  
  if (secretMessage.length > capacity) {
    console.log(`  ⚠️  Message too large for capacity`)
  }
  
  // Encode
  const encoded = technique.encode(coverText, secretMessage, { compress: true })
  
  if (!encoded.success) {
    console.log(`  ❌ Encoding failed: ${encoded.error}`)
    continue
  }
  
  console.log(`  ✅ Encoded successfully`)
  console.log(`  Encoded length: ${encoded.encodedText.length} chars`)
  
  // Decode
  const decoded = technique.decode(encoded.encodedText, { compressed: true })
  
  if (!decoded.success) {
    console.log(`  ❌ Decoding failed: ${decoded.error}`)
    continue
  }
  
  console.log(`  ✅ Decoded successfully`)
  console.log(`  Original: "${secretMessage}"`)
  console.log(`  Decoded:  "${decoded.message}"`)
  
  if (decoded.message === secretMessage) {
    console.log(`  ✅ PERFECT MATCH!`)
  } else {
    console.log(`  ❌ MISMATCH!`)
  }
  
  console.log()
}

console.log('🎉 Testing complete!')
