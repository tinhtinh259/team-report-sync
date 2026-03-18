import { createClient } from '@supabase/supabase-js'
import fetch from 'node-fetch'
import xlsx from 'xlsx'

// 🔐 Init Supabase
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
)

async function run() {
  try {
    console.log('🚀 Start sync...')

    // 📥 Fetch Excel file
    const res = await fetch(process.env.EXCEL_URL)

    if (!res.ok) {
      throw new Error(`Fetch failed: ${res.status}`)
    }

    const buffer = await res.arrayBuffer()

    // 📊 Read Excel
    const workbook = xlsx.read(buffer, { type: 'buffer' })
    const sheet = workbook.Sheets[workbook.SheetNames[0]]

    const data = xlsx.utils.sheet_to_json(sheet)

    console.log('📄 Total rows:', data.length)

    // 🧹 Clean + filter
    const rows = data
      .filter(row => String(row.synced).toLowerCase().trim() === 'false')
      .map(row => ({
        name: String(row.name || '').trim(),
        report: String(row.report || '').trim(),
        timestamp: row.timestamp
      }))
      .filter(row => row.name && row.timestamp)

    console.log('🧠 Rows to sync:', rows.length)

    if (rows.length === 0) {
      console.log('✅ No new data')
      return
    }

    // 📤 Insert (UPSERT chống duplicate)
    const { error } = await supabase
      .from('reports')
      .upsert(rows, {
        onConflict: 'name,timestamp'
      })

    if (error) {
      console.error('❌ Supabase error:', error)
      return
    }

    console.log(`✅ Synced ${rows.length} rows successfully`)
  } catch (err) {
    console.error('🔥 Error:', err.message)
  }
}

run()
