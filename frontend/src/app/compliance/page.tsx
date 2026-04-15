'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Download, FileUp, History, ShieldCheck, Truck, Factory } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { api, type AuditTrailResponse, type CPCBManifestResponse } from '@/lib/api'
import { getStoredBatches } from '@/lib/batch-store'

export default function CompliancePage() {
  const [manifests, setManifests] = useState<CPCBManifestResponse[]>([])
  const [selectedBatchId, setSelectedBatchId] = useState('')
  const [notes, setNotes] = useState('')
  const [audit, setAudit] = useState<AuditTrailResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [transporterName, setTransporterName] = useState('Demo Transport Co.')
  const [processorName, setProcessorName] = useState('Demo Recycling Processor')
  const [vehicleNumber, setVehicleNumber] = useState('KA-09-TR-1234')
  const [processorFacility, setProcessorFacility] = useState('Mysuru CDW Processing Yard')
  const [activeBatches, setActiveBatches] = useState<ReturnType<typeof getStoredBatches>>([])

  const batchIds = useMemo(() => activeBatches.map((b) => b.batch_id), [activeBatches])
  const selectedBatch = useMemo(
    () => activeBatches.find((b) => b.batch_id === selectedBatchId.trim()) ?? null,
    [activeBatches, selectedBatchId]
  )

  useEffect(() => {
    setActiveBatches(getStoredBatches().filter((b) => b.status !== 'archived'))
    const load = async () => {
      try {
        const res = await api.getCpcbManifests()
        setManifests(res.manifests)
      } catch {
        setManifests([])
      }
    }
    load()
  }, [])

  const generateManifest = async () => {
    if (!selectedBatchId.trim()) {
      setMessage('Select a batch first.')
      return
    }
    setLoading(true)
    setMessage(null)
    try {
      const row = await api.generateCpcbManifest({ batch_id: selectedBatchId.trim(), notes: notes.trim() || undefined })
      setManifests((prev) => [row, ...prev])
      setMessage(`Manifest generated: ${row.manifest_id}`)
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Failed to generate manifest')
    } finally {
      setLoading(false)
    }
  }

  const loadAudit = async () => {
    if (!selectedBatchId.trim()) return
    setLoading(true)
    try {
      const row = await api.getAuditTrail(selectedBatchId.trim())
      setAudit(row)
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Failed to load audit trail')
      setAudit(null)
    } finally {
      setLoading(false)
    }
  }

  const exportAuditPdf = () => {
    const batchId = selectedBatchId.trim()
    if (!batchId) {
      setMessage('Select a batch first.')
      return
    }
    const url = api.getAuditTrailExportUrl(batchId)
    window.open(url, '_blank', 'noopener,noreferrer')
    setMessage('Audit PDF export opened in a new tab.')
  }

  const processTransport = async () => {
    if (!selectedBatchId.trim()) {
      setMessage('Select a batch first.')
      return
    }
    setLoading(true)
    setMessage(null)
    try {
      const updated = await api.addAuditDemoTransport({
        batch_id: selectedBatchId.trim(),
        transporter_name: transporterName.trim() || undefined,
        transporter_vehicle_number: vehicleNumber.trim() || undefined,
        actor: 'demo-admin',
      })
      setAudit(updated)
      setMessage('Transport processed and added to audit trail.')
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Failed to process transport')
    } finally {
      setLoading(false)
    }
  }

  const processProcessing = async () => {
    if (!selectedBatchId.trim()) {
      setMessage('Select a batch first.')
      return
    }
    setLoading(true)
    setMessage(null)
    try {
      const updated = await api.addAuditDemoProcessing({
        batch_id: selectedBatchId.trim(),
        processor_name: processorName.trim() || undefined,
        processor_facility: processorFacility.trim() || undefined,
        actor: 'demo-admin',
      })
      setAudit(updated)
      setMessage('Processing completed and added to audit trail.')
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Failed to process recycling step')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen gradient-bg noise-overlay">
      <main className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold title-section">Compliance Center</h1>
            <p className="text-sm text-muted-foreground mt-1">Generate CPCB manifests and review audit trails.</p>
          </div>
          <Link href="/dashboard">
            <Button variant="outline">Back to Dashboard</Button>
          </Link>
        </div>

        <Card className="frost-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" />CPCB Export</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-1">
                <label className="text-sm font-semibold">Batch ID</label>
                <input
                  className="mt-2 w-full h-10 input-soft px-3 text-sm"
                  value={selectedBatchId}
                  onChange={(e) => setSelectedBatchId(e.target.value)}
                  list="known-batches"
                  placeholder="Type or select active batch ID…"
                />
                <datalist id="known-batches">
                  {batchIds.map((id) => (
                    <option key={id} value={id} />
                  ))}
                </datalist>
                <p className="text-xs text-muted-foreground mt-1">
                  Only active (not archived) batches are shown.
                </p>
              </div>
              <div className="md:col-span-2">
                <label className="text-sm font-semibold">Notes (optional)</label>
                <input
                  className="mt-2 w-full h-10 input-soft px-3 text-sm"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Transport conditions, remarks, etc."
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={generateManifest} disabled={loading}>
                <FileUp className="h-4 w-4 mr-2" />
                {loading ? 'Generating…' : 'Generate CPCB Manifest'}
              </Button>
              <Button variant="outline" onClick={loadAudit} disabled={loading || !selectedBatchId.trim()}>
                <History className="h-4 w-4 mr-2" />
                View Audit Trail
              </Button>
              <Button variant="outline" onClick={exportAuditPdf} disabled={loading || !selectedBatchId.trim()}>
                <Download className="h-4 w-4 mr-2" />
                Export Audit PDF
              </Button>
              <Button variant="outline" onClick={processTransport} disabled={loading || !selectedBatchId.trim()}>
                <Truck className="h-4 w-4 mr-2" />
                Process Transport
              </Button>
              <Button variant="outline" onClick={processProcessing} disabled={loading || !selectedBatchId.trim()}>
                <Factory className="h-4 w-4 mr-2" />
                Process Processing
              </Button>
            </div>
            {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              <div>
                <label className="text-sm font-semibold">Transporter</label>
                <input className="mt-2 w-full h-10 input-soft px-3 text-sm" value={transporterName} onChange={(e) => setTransporterName(e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-semibold">Vehicle Number</label>
                <input className="mt-2 w-full h-10 input-soft px-3 text-sm" value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-semibold">Processor</label>
                <input className="mt-2 w-full h-10 input-soft px-3 text-sm" value={processorName} onChange={(e) => setProcessorName(e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-semibold">Processor Facility</label>
                <input className="mt-2 w-full h-10 input-soft px-3 text-sm" value={processorFacility} onChange={(e) => setProcessorFacility(e.target.value)} />
              </div>
            </div>
            {selectedBatch ? (
              <div className="rounded-2xl border border-border bg-background/40 p-4 mt-2">
                <p className="text-sm font-semibold mb-2">Selected Batch Details</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                  <p><span className="text-muted-foreground">Batch ID:</span> {selectedBatch.batch_id}</p>
                  <p><span className="text-muted-foreground">Created:</span> {new Date(selectedBatch.created_at).toLocaleString()}</p>
                  <p><span className="text-muted-foreground">Category:</span> {String(selectedBatch?.payload?.primary_category ?? 'n/a')}</p>
                  <p><span className="text-muted-foreground">Subcategory:</span> {String(selectedBatch?.payload?.subcategory ?? 'n/a')}</p>
                  <p><span className="text-muted-foreground">Quantity:</span> {Number(selectedBatch?.payload?.quantity_tons ?? 0)} tons</p>
                  <p><span className="text-muted-foreground">Location:</span> {String(selectedBatch?.payload?.location ?? 'n/a')}</p>
                  <p><span className="text-muted-foreground">Decision:</span> {String(selectedBatch?.decision?.action ?? 'n/a')}</p>
                  <p><span className="text-muted-foreground">Value:</span> ₹{Number(selectedBatch?.decision?.economic_value_inr ?? 0).toLocaleString()}</p>
                  <p><span className="text-muted-foreground">CO₂ Savings:</span> {Number(selectedBatch?.decision?.co2_savings_kg ?? 0).toLocaleString()} kg</p>
                  <p><span className="text-muted-foreground">Compliance:</span> {selectedBatch?.batchRecord?.compliance_mode ? 'Enabled' : 'Disabled'}</p>
                  <p className="sm:col-span-2 break-all">
                    <span className="text-muted-foreground">Verification:</span> {String(selectedBatch?.batchRecord?.verification_status ?? 'pending')}
                  </p>
                  {selectedBatch?.batchRecord?.dpp_id ? (
                    <p className="sm:col-span-2 break-all">
                      <span className="text-muted-foreground">DPP ID:</span> {String(selectedBatch.batchRecord.dpp_id)}
                    </p>
                  ) : null}
                  {selectedBatch?.batchRecord?.blockchain_hash ? (
                    <p className="sm:col-span-2 break-all">
                      <span className="text-muted-foreground">Blockchain Hash:</span> {String(selectedBatch.batchRecord.blockchain_hash)}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card className="frost-card">
            <CardHeader>
              <CardTitle>Generated Manifests</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {manifests.length === 0 ? (
                <p className="text-sm text-muted-foreground">No manifests generated yet.</p>
              ) : (
                manifests.map((m) => (
                  <div key={m.manifest_id} className="rounded-xl border border-border p-3">
                    <p className="text-sm font-semibold">{m.manifest_id}</p>
                    <p className="text-xs text-muted-foreground">{m.batch_id} • {new Date(m.generated_at).toLocaleString()}</p>
                    <a
                      href={api.getCpcbManifestDownloadUrl(m.pdf_file_name)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex mt-2 text-sm text-primary hover:underline"
                    >
                      Download manifest
                    </a>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="frost-card">
            <CardHeader>
              <CardTitle>Audit Trail</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {!audit ? (
                <p className="text-sm text-muted-foreground">Select a batch and click “View Audit Trail”.</p>
              ) : audit.history.length === 0 ? (
                <p className="text-sm text-muted-foreground">No history found for this batch.</p>
              ) : (
                audit.history.map((entry, idx) => (
                  <div key={`${entry.batch_id}-${idx}-${entry.timestamp}`} className="rounded-xl border border-border p-3">
                    <p className="text-sm font-semibold flex items-center gap-2">
                      {entry.details?.stakeholder_type === 'transporter' ? <Truck className="h-4 w-4 text-primary" /> : null}
                      {entry.details?.stakeholder_type === 'processor' ? <Factory className="h-4 w-4 text-primary" /> : null}
                      {entry.action}
                    </p>
                    <p className="text-xs text-muted-foreground">{new Date(entry.timestamp).toLocaleString()}</p>
                    {entry.details?.name ? (
                      <p className="text-xs mt-1 text-muted-foreground">
                        {entry.details.stakeholder_type}: {entry.details.name}
                      </p>
                    ) : null}
                    {entry.chain_tx_hash ? <p className="text-xs mt-1 break-all">TX: {entry.chain_tx_hash}</p> : null}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}

