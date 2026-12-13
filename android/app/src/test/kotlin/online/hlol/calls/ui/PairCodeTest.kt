package online.hlol.calls.ui

import androidx.compose.ui.text.AnnotatedString
import org.junit.Assert.assertEquals
import org.junit.Test

class PairCodeTest {
    // What he typed is kept as up to 8 letters and digits; the dash is only drawn.
    @Test fun cleanCodeKeepsEightLettersAndDigitsUpperCase() {
        assertEquals("3UB7Q3J6", cleanCode("3ub7-q3j6 x"))
        assertEquals("3UB7", cleanCode("3UB7-"))
    }

    @Test fun theDashIsDrawnAfterFour() {
        assertEquals("3UB7", CodeDash.filter(AnnotatedString("3UB7")).text.text)
        assertEquals("3UB7-Q", CodeDash.filter(AnnotatedString("3UB7Q")).text.text)
        assertEquals("3UB7-Q3J6", CodeDash.filter(AnnotatedString("3UB7Q3J6")).text.text)
    }

    // The bug he hit: after the 5th character the cursor sat before it, so the next ones went in
    // backwards. With the dash drawn, the cursor after the 5th typed character is after it on screen.
    @Test fun theCursorFollowsTheTypedCharacterPastTheDash() {
        val m = CodeDash.filter(AnnotatedString("3UB7Q")).offsetMapping
        assertEquals(6, m.originalToTransformed(5))
        assertEquals(4, m.originalToTransformed(4))
        assertEquals(2, m.originalToTransformed(2))
        assertEquals(5, m.transformedToOriginal(6))
        assertEquals(4, m.transformedToOriginal(5))
        assertEquals(3, m.transformedToOriginal(3))
    }

    @Test fun pairSendsTheCodeWithItsDash() {
        assertEquals("3UB7-Q3J6", formatCode("3UB7Q3J6"))
    }
}
