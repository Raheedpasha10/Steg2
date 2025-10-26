// Whitespace manipulation encoding
// Binary encoding: 0 = single space, 1 = double space (or tab)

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
    const { useDoubleSpace = true } = options

    // Convert message to binary
    const binary = stringToBinary(secretMessage)

    // Split cover text into words
    const words = coverText.split(' ')

    if (words.length < binary.length) {
      return {
        success: false,
        error: 'Cover text too short for message',
      }
    }

    // Encode binary into spaces between words
    let result = ''
    for (let i = 0; i < words.length; i++) {
      result += words[i]
      if (i < words.length - 1) {
        if (i < binary.length) {
          const bit = binary[i]
          result += bit === '1' ? (useDoubleSpace ? '  ' : '\t') : ' '
        } else {
          result += ' '
        }
      }
    }

    return {
      success: true,
      encodedText: result,
      metadata: {
        technique: 'whitespace',
        originalLength: secretMessage.length,
        encodedLength: result.length,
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
    const { useDoubleSpace = true } = options

    // Extract spaces between words
    const spaces = encodedText.match(/[ \t]+/g) || []

    // Convert spaces to binary
    const binary = spaces
      .map(space => {
        if (useDoubleSpace) {
          return space.length > 1 ? '1' : '0'
        } else {
          return space === '\t' ? '1' : '0'
        }
      })
      .join('')

    // Convert binary to string
    const decoded = binaryToString(binary)

    // Clean up non-printable characters
    const cleaned = decoded.replace(/[\x00-\x1F\x7F-\x9F]/g, '')

    return {
      success: true,
      message: cleaned,
      metadata: {
        technique: 'whitespace',
        spacesFound: spaces.length,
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
  const doubleSpaces = (text.match(/  +/g) || []).length
  const tabs = (text.match(/\t/g) || []).length

  const detected = doubleSpaces > 0 || tabs > 0

  return {
    detected,
    confidence: detected ? (doubleSpaces + tabs > 10 ? 0.85 : 0.65) : 0,
    featuresFound: { doubleSpaces, tabs },
  }
}

export function getCapacity(coverText) {
  const words = coverText.split(' ')
  return Math.floor((words.length - 1) / 8) // bytes
}