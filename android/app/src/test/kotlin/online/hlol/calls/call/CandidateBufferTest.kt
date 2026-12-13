package online.hlol.calls.call

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class CandidateBufferTest {
    private val a = IceCandidateJson("candidate:a", "0", 0)
    private val b = IceCandidateJson("candidate:b", "0", 0)
    private val c = IceCandidateJson("candidate:c", "0", 0)

    @Test
    fun held_until_the_remote_description_then_applied_at_once() {
        val buf = CandidateBuffer()
        assertFalse(buf.add(a))
        assertFalse(buf.add(b))
        assertEquals(listOf(a, b), buf.remoteSet())
        assertTrue("after the answer, a candidate goes straight in", buf.add(c))
        assertEquals("nothing held twice", emptyList<IceCandidateJson>(), buf.remoteSet())
    }

    @Test
    fun clear_starts_over() {
        val buf = CandidateBuffer()
        buf.add(a)
        buf.remoteSet()
        buf.clear()
        assertFalse(buf.add(b))
        assertEquals(listOf(b), buf.remoteSet())
    }
}
