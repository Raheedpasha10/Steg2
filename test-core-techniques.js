// Direct test with suitable cover texts for each technique
import * as zeroWidth from './lib/stego/zero-width.js'
import * as whitespace from './lib/stego/whitespace.js'
import * as homoglyph from './lib/stego/homoglyph.js'
import * as synonym from './lib/stego/synonym.js'

const secretMessage = 'Secret'

const tests = [
  {
    name: 'zero-width',
    technique: zeroWidth,
    coverText: 'This is a sample cover text with enough space for testing hidden messages.'
  },
  {
    name: 'whitespace',
    technique: whitespace,
    coverText: `This is a test message.
It has multiple lines.
Each line can encode data.
More lines mean more capacity.
We need enough lines for testing.
This should work well now.
Adding more lines here.
Almost done with the test.
Last line for good measure.`
  },
  {
    name: 'homoglyph',
    technique: homoglyph,
    coverText: 'Аерорапп роеору aеpocaсe computer access peach ocean cape opera race  repeat accurate attack operate'
  },
  {
    name: 'synonym',
    technique: synonym,
    coverText: 'The good weather was bad today. It was big and small at the same time. I felt happy but also sad about it.'
  },
]

console.log('🧪 Testing techniques with suitable cover texts...\n')

for (const test of tests) {
  console.log(`Testing: ${test.name}`)
  
  const capacity = test.technique.getCapacity(test.coverText)
  console.log(`  Capacity: ${capacity} bytes`)
  console.log(`  Message: ${secretMessage.length} bytes`)
  
  // Encode
  const encoded = test.technique.encode(test.coverText, secretMessage, { compress: true })
  
  if (!encoded.success) {
    console.log(`  ❌ Encoding failed: ${encoded.error}\n`)
    continue
  }
  
  console.log(`  ✅ Encoded successfully`)
  
  // Decode
  const decoded = test.technique.decode(encoded.encodedText, { compressed: true })
  
  if (!decoded.success) {
    console.log(`  ❌ Decoding failed: ${decoded.error}\n`)
    continue
  }
  
  console.log(`  ✅ Decoded successfully`)
  console.log(`  Original: "${secretMessage}"`)
  console.log(`  Decoded:  "${decoded.message}"`)
  
  if (decoded.message === secretMessage) {
    console.log(`  ✅ PERFECT MATCH!\n`)
  } else {
    console.log(`  ❌ MISMATCH!\n`)
  }
}

console.log('🎉 Testing complete!')
