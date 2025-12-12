"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { useApi } from "@/hooks/use-api"
import { format } from "date-fns"
import { Settings } from "lucide-react"
import Link from "next/link"

export default function SmsHistoryPage() {
  const [page, setPage] = useState(1)
  const { toast } = useToast()

  const {
    data: smsData,
    loading: smsLoading,
    refetch: refetchSmsLogs,
  } = useApi<{
    logs: Array<{
      _id: string
      message: string
      totalRecipients: number
      successfulSends: number
      failedSends: number
      sentBy: string
      createdAt: string
      senderId: string
    }>
    pagination: {
      page: number
      limit: number
      total: number
      pages: number
    }
  }>(`/api/sms/logs?page=${page}&limit=10`)

  const logs = smsData?.logs || []
  const pagination = smsData?.pagination || { page: 1, limit: 10, total: 0, pages: 1 }

  useEffect(() => {
    refetchSmsLogs()
  }, [page])

  const getStatusVariant = (successful: number, failed: number) => {
    if (failed === 0) return "success"
    if (successful === 0) return "destructive"
    return "warning"
  }

  const getStatusText = (successful: number, failed: number) => {
    if (failed === 0) return "Success"
    if (successful === 0) return "Failed"
    return "Partial Success"
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">SMS History</h1>
          <p className="text-muted-foreground">View sent SMS messages and their status</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/dashboard/sms/settings">
            <Settings className="mr-2 h-4 w-4" />
            Settings
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>SMS Logs</CardTitle>
              <CardDescription>History of all sent SMS messages</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Message</TableHead>
                <TableHead>Recipients</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Sent By</TableHead>
                <TableHead>Sender ID</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {smsLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-4">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-4">
                    No SMS logs found
                  </TableCell>
                </TableRow>
              ) : (
                logs.map((log) => (
                  <TableRow key={log._id}>
                    <TableCell>
                      {format(new Date(log.createdAt), "MMM d, yyyy h:mm a")}
                    </TableCell>
                    <TableCell className="max-w-xs truncate">
                      {log.message}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span>Total: {log.totalRecipients}</span>
                        <span className="text-sm text-green-600">
                          Success: {log.successfulSends}
                        </span>
                        <span className="text-sm text-red-600">
                          Failed: {log.failedSends}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusVariant(log.successfulSends, log.failedSends) as any}>
                        {getStatusText(log.successfulSends, log.failedSends)}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">{log.sentBy}</TableCell>
                    <TableCell>{log.senderId}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          {pagination.pages > 1 && (
            <div className="flex justify-between items-center mt-4">
              <Button
                variant="outline"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {page} of {pagination.pages}
              </span>
              <Button
                variant="outline"
                onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                disabled={page === pagination.pages}
              >
                Next
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
