
'use client';
import React, { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useDropzone } from 'react-dropzone';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { CloudUpload, X, File as FileIcon } from 'lucide-react';

// --- Main Create Task Component ---
const CreateTaskPage: React.FC = () => {
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // --- Form State ---
  const [clientName, setClientName] = useState('');
  const [phone, setPhone] = useState('');
  const [service, setService] = useState('');
  const [language, setLanguage] = useState('');
  const [deliveryDuration, setDeliveryDuration] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState<File[]>([]);

  // --- File Dropzone ---
  const onDrop = useCallback((acceptedFiles: File[]) => {
    setFiles(prevFiles => [...prevFiles, ...acceptedFiles]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop });

  const removeFile = (fileName: string) => {
    setFiles(prevFiles => prevFiles.filter(f => f.name !== fileName));
  };

  // --- Handle Form Submission (Client-Side) ---
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);

    try {
      const fd = new FormData();
      fd.append('clientName', clientName);
      fd.append('phone', phone);
      fd.append('service', service);
      fd.append('language', language);
      fd.append('deliveryDuration', deliveryDuration);
      fd.append('paymentMethod', paymentMethod);
      fd.append('notes', notes);
      files.forEach((f) => fd.append('files', f, f.name));

      const res = await fetch("/api/create-task", { method: "POST", body: fd });
      
      const data = await res.json();

      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Failed to create task.");
      }

      toast({
        title: "Success!",
        description: "Task has been created successfully.",
      });
      router.push("/dashboard");
      
    } catch (err: any) {
      console.error(err);
      toast({
        title: "Error",
        description: err.message || 'An unexpected error occurred.',
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold tracking-tight font-headline">Create New Task</h1>
      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Task Details</CardTitle>
            <CardDescription>Fill out the form below to create a new task.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="clientName">Client Name</Label>
                <Input id="clientName" required value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="e.g. John Doe" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input id="phone" type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. +1234567890" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="service">Service</Label>
                <Select required onValueChange={setService} value={service}>
                  <SelectTrigger id="service"><SelectValue placeholder="Select a service" /></SelectTrigger>
                  <SelectContent>
                    {[ 'sira-ats', 'sira-standard', 'linkedin-profile', 'europass-cv', 'portfolio', 'apply-1000-jobs', 'cv-enhancement', 'gulf-cv' ].map(s => <SelectItem key={s} value={s}>{s.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
               <div className="space-y-2">
                <Label htmlFor="language">Language</Label>
                <Select required onValueChange={setLanguage} value={language}>
                  <SelectTrigger id="language"><SelectValue placeholder="Select a language" /></SelectTrigger>
                  <SelectContent>
                    {[ 'arabic', 'english', 'bilingual-ar-en', 'french', 'german' ].map(l => <SelectItem key={l} value={l}>{l.charAt(0).toUpperCase() + l.slice(1).replace(/-/g, ' ')}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="deliveryDuration">Delivery Duration</Label>
                <Select required onValueChange={setDeliveryDuration} value={deliveryDuration}>
                  <SelectTrigger id="deliveryDuration"><SelectValue placeholder="Select delivery time" /></SelectTrigger>
                  <SelectContent>
                    {[ '3-hours', '6-hours', '12-hours', '24-hours', '48-hours', '72-hours' ].map(d => <SelectItem key={d} value={d}>{d.replace('-', ' ')}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="paymentMethod">Payment Method</Label>
                 <Select required onValueChange={setPaymentMethod} value={paymentMethod}>
                  <SelectTrigger id="paymentMethod"><SelectValue placeholder="Select payment method" /></SelectTrigger>
                  <SelectContent>
                    {[ 'instapay', 'vodafone-cash-1', 'vodafone-cash-2', 'paysky-request', 'cashier-link', 'bank-transfer' ].map(p => <SelectItem key={p} value={p}>{p.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add any relevant notes here..." />
            </div>
            <div className="space-y-2">
              <Label>File Attachments</Label>
              <div {...getRootProps()} className={`flex justify-center items-center flex-col p-8 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${isDragActive ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'}`}>
                <input {...getInputProps()} />
                <CloudUpload className="h-10 w-10 text-muted-foreground mb-2" />
                <p className="text-muted-foreground">Drag & drop files here, or click to browse.</p>
              </div>
               {files.length > 0 && (
                <div className="mt-4 space-y-2">
                  <h4 className="font-medium">Attached Files:</h4>
                  <ul className="divide-y divide-border rounded-lg border">
                    {files.map((file) => (
                      <li key={file.name} className="flex items-center justify-between p-2">
                        <div className="flex items-center gap-2">
                          <FileIcon className="h-5 w-5 text-muted-foreground" />
                          <span className="text-sm">{file.name}</span>
                          <span className="text-xs text-muted-foreground">({(file.size / 1024).toFixed(2)} KB)</span>
                        </div>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeFile(file.name)}>
                          <X className="h-4 w-4" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Creating Task...' : 'Create Task'}
            </Button>
          </CardContent>
        </Card>
      </form>
    </div>
  );
};

export default CreateTaskPage;
