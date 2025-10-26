// Homoglyph substitution encoding
// Uses visually similar Unicode characters

const HOMOGLYPH_MAP = {
  // Latin -> Cyrillic
  'a': ['а', 'a'], // Latin a, Cyrillic а
  'e': ['е', 'e'], // Latin e, Cyrillic е
  'o': ['о', 'o'], // Latin o, Cyrillic о
  'p': ['р', 'p'], // Latin p, Cyrillic р
  'c': ['с', 'c'], // Latin c, Cyrillic с
  'y': ['у', 'y'], // Latin y, Cyrillic у
  'x': ['х', 'x'], // Latin x, Cyrillic х
  'i': ['і', 'i'], // Latin i, Cyrillic і
  's': ['ѕ', 's'], // Latin s, Cyrillic ѕ
  'j': ['ј', 'j'], // Latin j, Cyrillic ј
  'A': ['А', 'A'], // Latin A, Cyrillic А
  'B': ['В', 'B'], // Latin B, Cyrillic В
  'C': ['С', 'C'], // Latin C, Cyrillic С
  'E': ['Е', 'E'], // Latin E, Cyrillic Е
  'H': ['Н', 'H'], // Latin H, Cyrillic Н
  'K': ['К', 'K'], // Latin K, Cyrillic К
  'M': ['М', 'M'], // Latin M, Cyrillic М
  'O': ['О', 'O'], // Latin O, Cyrillic О
  'P': ['Р', 'P'], // Latin P, Cyrillic Р
  'T': ['Т', 'T'], // Latin T, Cyrillic Т
  'X': ['Х', 'X'], // Latin X, Cyrillic Х
  'Y': ['Υ', 'Y'], // Latin Y, Greek Υ
}

function stringToBinary(str) {
  return Array.from(str)
    .map(char => char.charCodeAt(0).toString(2).padStart(8, '0'))
    .join('')
}

function binaryToString(binary) {
  const bytes = binary.match(/.{1,8}/g) || []
  return bytes.map(byte => String.fromCharCode(parseInt(byte, 2))).join('')
}

export function encode(coverText, secretMessage, options = {}) {
  try {
    // Convert message to binary
    const binary = stringToBinary(secretMessage)

    // Find substitutable characters in cover text
    const coverChars = Array.from(coverText)
    const substitutablePositions = []

    coverChars.forEach((char, index) => {
      if (HOMOGLYPH_MAP[char]) {
        substitutablePositions.push(index)
      }
    })

    if (substitutablePositions.length < binary.length) {
      return {
        success: false,
        error: 'Not enough substitutable characters in cover text',
      }
    }

    // Encode binary by choosing homoglyph variants
    let result = [...coverChars]
    for (let i = 0; i < binary.length && i < substitutablePositions.length; i++) {
      const position = substitutablePositions[i]
      const bit = binary[i]
      const char = coverChars[position]
      const variants = HOMOGLYPH_MAP[char]

      if (variants) {
        result[position] = bit === '1' ? variants[0] : variants[1]
      }
    }

    return {
      success: true,
      encodedText: result.join(''),
      metadata: {
        technique: 'homoglyph',
        originalLength: secretMessage.length,
        substitutions: Math.min(binary.length, substitutablePositions.length),
        coverLength: coverText.length,
      },
    }
  } catch (error) {
    return {
      success: false,
      error: error.message,
    }
  }
}

export function decode(encodedText, options = {}) {
  try {
    // Extract binary from homoglyphs
    const chars = Array.from(encodedText)
    let binary = ''

    for (const char of chars) {
      // Check if this char is a homoglyph variant
      for (const [original, variants] of Object.entries(HOMOGLYPH_MAP)) {
        if (char === variants[0]) {
          binary += '1'
          break
        } else if (char === variants[1] && char !== original) {
          // Only count if it's actually been substituted
          binary += '0'
          break
        }
      }
    }

    if (binary.length === 0) {
      return {
        success: false,
        error: 'No homoglyphs found',
      }
    }

    // Convert binary to string
    const decoded = binaryToString(binary)

    // Clean up non-printable characters
    const cleaned = decoded.replace(/[\x00-\x1F\x7F-\x9F]/g, '')

    return {
      success: true,
      message: cleaned,
      metadata: {
        technique: 'homoglyph',
        homoglyphsFound: binary.length,
      },
    }
  } catch (error) {
    return {
      success: false,
      error: error.message,
    }
  }
}

export function detect(text) {
  let homoglyphCount = 0
  const chars = Array.from(text)

  for (const char of chars) {
    for (const variants of Object.values(HOMOGLYPH_MAP)) {
      if (char === variants[0]) {
        homoglyphCount++
        break
      }
    }
  }

  return {
    detected: homoglyphCount > 0,
    confidence: homoglyphCount > 10 ? 0.90 : homoglyphCount > 5 ? 0.70 : 0.5,
    homoglyphsFound: homoglyphCount,
  }
}

export function getCapacity(coverText) {
  let substitutableChars = 0
  Array.from(coverText).forEach(char => {
    if (HOMOGLYPH_MAP[char]) substitutableChars++
  })
  return Math.floor(substitutableChars / 8) // bytes
}