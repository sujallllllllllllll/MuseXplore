/**
 * Voice Availability Checker
 * 
 * This utility helps diagnose speech synthesis issues.
 * Add this to your browser console to check available voices:
 * 
 * Usage:
 * 1. Open browser console (F12)
 * 2. Copy and paste this code
 * 3. Run: checkVoiceAvailability()
 */

export function checkVoiceAvailability() {
  const voices = window.speechSynthesis.getVoices();
  
  console.log('=== Speech Synthesis Voice Availability ===');
  console.log(`Total voices available: ${voices.length}`);
  console.log('');
  
  // Check for specific languages
  const languages = {
    'en': 'English',
    'hi': 'Hindi',
    'mr': 'Marathi'
  };
  
  Object.entries(languages).forEach(([code, name]) => {
    const matchingVoices = voices.filter(v => 
      v.lang.startsWith(code) || v.lang.includes(code)
    );
    
    console.log(`${name} (${code}):`);
    if (matchingVoices.length > 0) {
      matchingVoices.forEach(v => {
        console.log(`  ✓ ${v.name} (${v.lang}) - ${v.localService ? 'Local' : 'Remote'}`);
      });
    } else {
      console.log(`  ✗ No ${name} voices found`);
    }
    console.log('');
  });
  
  console.log('All available voices:');
  voices.forEach((v, i) => {
    console.log(`${i + 1}. ${v.name} (${v.lang}) - ${v.localService ? 'Local' : 'Remote'}`);
  });
  
  console.log('');
  console.log('=== Recommendations ===');
  
  const hasHindi = voices.some(v => v.lang.startsWith('hi'));
  const hasMarathi = voices.some(v => v.lang.startsWith('mr'));
  
  if (!hasHindi) {
    console.log('⚠️ No Hindi voices detected.');
    console.log('   Install Hindi language support in your OS:');
    console.log('   - Windows: Settings > Time & Language > Language > Add Hindi');
    console.log('   - macOS: System Preferences > Accessibility > Speech > System Voice > Customize');
    console.log('   - Android: Settings > System > Languages & input > Text-to-speech > Install voice data');
  }
  
  if (!hasMarathi) {
    console.log('⚠️ No Marathi voices detected.');
    console.log('   Install Marathi language support in your OS:');
    console.log('   - Windows: Settings > Time & Language > Language > Add Marathi');
    console.log('   - macOS: System Preferences > Accessibility > Speech > System Voice > Customize');
    console.log('   - Android: Settings > System > Languages & input > Text-to-speech > Install voice data');
    console.log('');
    console.log('   Note: Marathi TTS support is limited on many systems.');
    console.log('   The app will attempt to use the default voice with Marathi text.');
  }
  
  return {
    totalVoices: voices.length,
    hasEnglish: voices.some(v => v.lang.startsWith('en')),
    hasHindi,
    hasMarathi,
    voices
  };
}

// Auto-run when voices are loaded
if (typeof window !== 'undefined') {
  window.speechSynthesis.onvoiceschanged = () => {
    console.log('Speech synthesis voices loaded. Run checkVoiceAvailability() to see details.');
  };
}
