package com.example

import com.example.engine.WorldShareCodec
import com.example.model.WorldTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
class WorldShareCodecTest {

    @Test
    fun `encode and decode round-trips world metadata and delta`() {
        val code = WorldShareCodec.encode(
            name = "Sky|Castle",
            theme = WorldTheme.FANTASY,
            seed = 4242,
            delta = "1,2,3:5;4,5,6:7"
        )
        val decoded = WorldShareCodec.decode(code)
        assertNotNull(decoded)
        assertEquals("Sky Castle", decoded!!.name)
        assertEquals(WorldTheme.FANTASY, decoded.theme)
        assertEquals(4242, decoded.seed)
        assertEquals("1,2,3:5;4,5,6:7", decoded.delta)
    }

    @Test
    fun `decode rejects invalid prefix or malformed base64`() {
        assertNull(WorldShareCodec.decode("INVALID:abc"))
        assertNull(WorldShareCodec.decode("VSMART1:not_valid_base64!!!"))
        assertNull(WorldShareCodec.decode(""))
    }
}
