import { createClient } from '@supabase/supabase-js'
import fetch from 'node-fetch'
import xlsx from 'xlsx'

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
)

async function run() {
  const res = await fetch(process.env.EXCEL_URL)
  const buffer = await res.arrayBuffer()

  const workbook = xlsx.read(buffer, { type: 'buffer' })
  const sheet = workbook.Sheets[workbook.SheetNames[0]]

  const data = xlsx.utils.sheet_to_json(sheet)

  const rows = data
    .filter(row => row.synced === false || row.synced === 'FALSE')
    .map(row => ({
      name: row.name,
      report: row.report,
      timestamp: row.timestamp
    }))

  if (rows.length > 0) {
    await supabase.from('reports').insert(rows)
    console.log('Synced:', rows.length)
  } else {
    console.log('No new data')
  }
}

run()
