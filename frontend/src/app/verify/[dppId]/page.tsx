'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { BadgeCheck, AlertCircle, Clock3, ExternalLink } from 'lucide-react'
import { api, DPPVerifyResponse } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export default function VerifyDppPage() {
  const params = useParams<{ dppId: string }>()
  const dppId = params?.dppId
  const [data, setData] = useState<DPPVerifyResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!dppId) return
    api.verifyDpp(dppId).then(setData).catch((e) => setError(e instanceof Error ? e.message : 'Verification failed'))
  }, [dppId])

  const status = data?.verification_status ?? 'pending'
  const anchored = status === 'anchored' && data?.verified
  const pending = status.startsWith('pending')
  const sepoliaTxLink = data?.tx_hash ? `https://sepolia.etherscan.io/tx/${data.tx_hash}` : null

  return (
    <main className="max-w-2xl mx-auto px-4 py-10 gradient-bg min-h-screen">
      <h1 className="text-3xl font-black mb-2 font-heading">DPP Verification</h1>
      <p className="text-sm text-muted-foreground mb-6">Verify construction waste record authenticity via backend + chain metadata.</p>

      {error ? (
        <Card className="rounded-2xl border-red-500/30">
          <CardContent className="p-4 text-sm text-red-500">{error}</CardContent>
        </Card>
      ) : null}

      <Card className="rounded-3xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {anchored ? <BadgeCheck className="w-5 h-5 text-green-600" /> : pending ? <Clock3 className="w-5 h-5 text-amber-500" /> : <AlertCircle className="w-5 h-5 text-red-500" />}
            {anchored ? 'Verified on Chain' : pending ? 'Verification Pending' : 'Verification Failed'}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {status === 'pending_config' && data?.missing_fields?.length ? (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
              <div className="font-medium mb-1">Ethereum setup incomplete</div>
              <div className="text-xs">Missing: {data.missing_fields.join(', ')}</div>
              {data.error ? <div className="text-xs mt-1 text-muted-foreground">{data.error}</div> : null}
            </div>
          ) : null}
          {status !== 'pending_config' && pending && data?.error ? (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
              <div className="font-medium mb-1">Pending reason</div>
              <div className="text-xs break-all">{data.error}</div>
            </div>
          ) : null}
          <div><span className="text-muted-foreground">DPP ID:</span> <span className="font-mono">{data?.dpp_id ?? dppId}</span></div>
          <div><span className="text-muted-foreground">Batch ID:</span> <span className="font-mono">{data?.batch_id ?? 'n/a'}</span></div>
          <div><span className="text-muted-foreground">Network:</span> {data?.network ?? 'sepolia'}</div>
          <div><span className="text-muted-foreground">Contract:</span> <span className="font-mono break-all">{data?.contract_address ?? 'n/a'}</span></div>
          <div><span className="text-muted-foreground">Tx Hash:</span> <span className="font-mono break-all">{data?.tx_hash ?? 'n/a'}</span></div>
          <div><span className="text-muted-foreground">Block:</span> {data?.block_number ?? 'n/a'}</div>
          {data?.explorer_url ? (
            <a href={data.explorer_url} target="_blank" rel="noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">
              View on explorer <ExternalLink className="w-3 h-3" />
            </a>
          ) : null}
          {sepoliaTxLink ? (
            <a href={sepoliaTxLink} target="_blank" rel="noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">
              Verify transaction on Sepolia Etherscan <ExternalLink className="w-3 h-3" />
            </a>
          ) : null}
        </CardContent>
      </Card>

      <div className="mt-4">
        <Link href="/batch">
          <Button variant="outline">Back to Batch</Button>
        </Link>
      </div>
    </main>
  )
}
