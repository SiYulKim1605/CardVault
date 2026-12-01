package com.cardvault.app

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import java.net.HttpURLConnection
import java.net.URL

/**
 * CardVault public repository JSON reader.
 * Raw GitHub files are public; no user login/token is required.
 */
object CardVaultApi {
    private const val EVENTS_URL =
        "https://raw.githubusercontent.com/SiYulKim1605/CardVault/main/data/events.json"
    private const val CARDS_URL =
        "https://raw.githubusercontent.com/SiYulKim1605/CardVault/main/data/cards.json"

    suspend fun getEvents(): JSONArray = getArray(EVENTS_URL)
    suspend fun getCards(): JSONArray = getArray(CARDS_URL)

    private suspend fun getArray(address: String): JSONArray = withContext(Dispatchers.IO) {
        val connection = (URL(address).openConnection() as HttpURLConnection).apply {
            requestMethod = "GET"
            connectTimeout = 10000
            readTimeout = 10000
            setRequestProperty("Cache-Control", "no-cache")
        }
        try {
            if (connection.responseCode !in 200..299) {
                throw IllegalStateException("CardVault 데이터 요청 실패: ${connection.responseCode}")
            }
            JSONArray(connection.inputStream.bufferedReader(Charsets.UTF_8).use { it.readText() })
        } finally {
            connection.disconnect()
        }
    }
}
