'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export default function VerifyEntryPage() {
  const router = useRouter()
  const [qrData, setQrData] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!qrData.trim()) {
      setError('Paste QR payload to continue.')
      return
    }
    setLoading(true)
    try {
      const res = await api.verifyDppByQr({ qr_data: qrData.trim() })
      if (!res.dpp_id) {
        throw new Error('Could not identify DPP from QR payload')
      }
      router.push(`/verify/${encodeURIComponent(res.dpp_id)}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'QR verification failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="max-w-2xl mx-auto px-4 py-10 gradient-bg min-h-screen">
      <h1 className="text-3xl font-black mb-2 font-heading">Verify by QR</h1>
      <p className="text-sm text-muted-foreground mb-6">Paste scanned QR payload to open DPP verification details.</p>

      <Card className="rounded-3xl">
        <CardHeader>
          <CardTitle>QR Payload</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-3" onSubmit={onSubmit}>
            <textarea
              className="w-full input-soft p-3 bg-transparent min-h-36 text-sm"
              placeholder='Paste QR data, for example: {"v":1,"dpp_id":"DPP-...","verify_url":"http://localhost:3000/verify/DPP-..."}'
              value={qrData}
              onChange={(e) => setQrData(e.target.value)}
            />
            {error ? <p className="text-sm text-red-500">{error}</p> : null}
            <div className="flex gap-2">
              <Button type="submit" disabled={loading}>{loading ? 'Verifying...' : 'Verify QR'}</Button>
              <Link href="/batch">
                <Button variant="outline" type="button">Back to Batch</Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
