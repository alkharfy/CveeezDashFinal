'use client';

import * as React from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useRouter } from 'next/navigation';
import { Save, RotateCcw, Plus, Trash2, CloudUpload } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db, storage } from '@/lib/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import type { Attachment, Task } from '@/lib/types';
import { useAuth } from '@/hooks/use-auth';


const SERVICE_TYPES = [
  'سيرة ذاتية (ATS)',
  'سيرة ذاتية (Standard)',
  'تحسين بروفايل لينكدإن',
  'سيرة ذاتية بنمط Europass',
  'بورتفوليو أعمال',
  'التقديم على 1000 وظيفة',
  'تعديل/تحسين السيرة',
  'سيرة ذاتية بنمط الخليج',
] as const;

const LANGUAGES = ['عربي','إنجليزي','ثنائي (ع+E)','فرنسي','ألماني','صيني','ياباني','روسي','برتغالي'] as const;
const DELIVERY_OPTIONS = ['3 ساعات','6 ساعات','12 ساعة','24 ساعة','48 ساعة','72 ساعة'] as const;
const PAYMENT_METHODS = [
  'instapay',
  'فودفون كاش 1065236963',
  'فودفون كاش 01029010778',
  'Payment request paysky',
  'لينك دفع كاشير',
  'تحويله بنكيه',
] as const;

const MONTHS = ['يناير','فبراير','مارس','إبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];

const moneySchema = z.coerce.number().min(0);
const emailOpt = z.string().trim().optional()
  .refine(v => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), { message: 'صيغة بريد غير صحيحة' });

const experienceItemSchema = z.object({
  companyName: z.string().min(1, 'اسم الشركة مطلوب'),
  jobTitle: z.string().min(1, 'المسمى الوظيفي مطلوب'),
  startMonth: z.string().min(1, 'شهر البداية مطلوب'),
  startYear: z.string().min(4, 'سنة البداية غير صالحة').max(4, 'سنة البداية غير صالحة'),
  endMonth: z.string().optional(),
  endYear: z.string().optional(),
  isCurrent: z.boolean().default(false),
  notes: z.string().optional().default(''),
}).refine(v => v.isCurrent ? (!v.endMonth && !v.endYear) : true, {
  path: ['endMonth'], message: 'لا تدخل تاريخ نهاية للوظيفة الحالية'
});

const serviceItemSchema = z.object({
  type: z.enum(SERVICE_TYPES),
  language: z.enum(LANGUAGES),
  delivery: z.enum(DELIVERY_OPTIONS),
  notes: z.string().optional(),
});

const fileSchema = z.instanceof(FileList).optional();

const schema = z.object({
  fullName: z.string().min(2, 'الاسم الكامل مطلوب'),
  jobTitle: z.string().optional(),
  phone: z.string().min(5, 'رقم الهاتف مطلوب'),
  email: emailOpt,
  whatsapp: z.string().optional(),
  address: z.string().optional(),
  education: z.string().optional(),

  skillsText: z.string().optional(),
  skillsList: z.array(z.string().min(1)).default([]),

  experienceText: z.string().optional(),
  experienceList: z.array(experienceItemSchema).default([]),

  taskDate: z.string().min(1, 'تاريخ المهمة مطلوب'),

  services: z.array(serviceItemSchema).min(1, 'يجب إضافة خدمة واحدة على الأقل'),

  assignDesigner: z.string().min(1, 'يجب تعيين مصمم'),
  assignModerator: z.string().min(1, 'يجب تعيين مودريتور'),

  totalAmount: moneySchema,
  paidAmount: moneySchema,
  currency: z.literal('EGP').default('EGP'),
  paymentMethod: z.enum(PAYMENT_METHODS).default('instapay'),

  cvOld: fileSchema,
  certificates: fileSchema,
  images: fileSchema,
  payment1: fileSchema,
  payment2: fileSchema,

  notes: z.string().optional(),
}).refine(v => (v.paidAmount || 0) <= (v.totalAmount || 0), {
  path: ['paidAmount'], message: 'المبلغ المدفوع لا يمكن أن يكون أكبر من المبلغ الإجمالي'
});

type FormValues = z.infer<typeof schema>;

async function uploadFile(file: File, taskId: string, path: string): Promise<Attachment> {
    const storageRef = ref(storage, `tasks/${taskId}/${path}/${Date.now()}_${file.name}`);
    const snapshot = await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(snapshot.ref);
    return {
        name: file.name,
        path: snapshot.ref.fullPath,
        contentType: snapshot.metadata.contentType || file.type,
        size: snapshot.metadata.size,
        uploadedAt: serverTimestamp() as any, // Will be replaced by server
        uploadedBy: '', // Can be filled by a function if needed
        url: downloadURL
    };
}


export default function CreateTaskPage() {
  const { toast } = useToast();
  const router = useRouter();
  const { user } = useAuth();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: '',
      jobTitle: '',
      phone: '',
      email: '',
      whatsapp: '',
      address: '',
      education: '',
      skillsText: '',
      skillsList: [],
      experienceText: '',
      experienceList: [],
      taskDate: new Date().toISOString().slice(0,10),
      services: [{ type: 'سيرة ذاتية (ATS)', language: 'عربي', delivery: '24 ساعة', notes: '' }],
      assignDesigner: '',
      assignModerator: '',
      totalAmount: 0,
      paidAmount: 0,
      currency: 'EGP',
      paymentMethod: 'instapay',
      notes: '',
    }
  });

  const { fields: expFields, append: expAppend, remove: expRemove } = useFieldArray({ control: form.control, name: 'experienceList' });
  const { fields: svcFields, append: svcAppend, remove: svcRemove } = useFieldArray({ control: form.control, name: 'services' });
  const { fields: skillFields, append: skillAppend, remove: skillRemove } = useFieldArray({ control: form.control, name: 'skillsList' });

  const [newSkill, setNewSkill] = React.useState('');
  const remaining = Math.max(0, (form.watch('totalAmount')||0) - (form.watch('paidAmount')||0));
  const [isSubmitting, setSubmitting] = React.useState(false);

  async function onSubmit(values: FormValues) {
    if (!user) {
        toast({ title: 'خطأ', variant: 'destructive', description: 'يجب تسجيل الدخول لإنشاء مهمة.' });
        return;
    }
    setSubmitting(true);
    try {
        // 1. Create task document in Firestore first to get an ID
        const taskDocRef = collection(db, 'tasks');
        const docRef = await addDoc(taskDocRef, {
            // Minimal data to create the doc
            title: `مهمة جديدة لـ ${values.fullName}`,
            status: 'new',
            priority: 'medium',
            creator: {
                uid: user.uid,
                name: user.displayName,
                role: user.role
            },
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        });
        const taskId = docRef.id;
        
        // 2. Upload files to Storage
        const attachmentUploads: Promise<Attachment>[] = [];
        const fileFields = ['cvOld', 'certificates', 'images', 'payment1', 'payment2'] as const;
        
        fileFields.forEach(fieldName => {
            const fileList = values[fieldName];
            if (fileList) {
                for (let i = 0; i < fileList.length; i++) {
                    const file = fileList[i];
                    attachmentUploads.push(uploadFile(file, taskId, fieldName));
                }
            }
        });
        
        const attachments = await Promise.all(attachmentUploads);

        // 3. Create Airtable record via backend API
        const fd = new FormData();
        const { cvOld, certificates, images, payment1, payment2, ...otherDetails } = values;

        Object.entries(otherDetails).forEach(([key, value]) => {
            if (value !== undefined && value !== null) {
                if (Array.isArray(value)) {
                    fd.append(key, JSON.stringify(value));
                } else {
                    fd.append(key, String(value));
                }
            }
        });

        const res = await fetch('/api/create-task', { method: 'POST', body: fd });
        const data = await res.json();
        
        if (!res.ok || !data?.ok) {
            throw new Error(data?.error || 'فشل إنشاء المهمة في Airtable.');
        }
        
        const airtableRecordId = data.airtable?.records?.[0]?.id;

        // 4. Update Firestore task with full details
        const taskDetailsForFirestore = { ...values };
        delete (taskDetailsForFirestore as any).cvOld;
        delete (taskDetailsForFirestore as any).certificates;
        delete (taskDetailsForFirestore as any).images;
        delete (taskDetailsForFirestore as any).payment1;
        delete (taskDetailsForFirestore as any).payment2;
        

        const finalTaskData: Partial<Task> = {
            title: `مهمة لـ ${values.fullName} - ${values.services[0].type}`,
            description: values.notes || '',
            assignees: {
                designerId: values.assignDesigner,
                moderatorId: values.assignModerator,
            },
            client: {
                name: values.fullName,
                phone: values.phone,
                notes: JSON.stringify({ // Store all other fields as notes
                    jobTitle: values.jobTitle,
                    email: values.email,
                    whatsapp: values.whatsapp,
                    address: values.address,
                    education: values.education,
                    skillsText: values.skillsText,
                    skillsList: values.skillsList,
                    experienceText: values.experienceText,
                    experienceList: values.experienceList,
                    services: values.services,
                    totalAmount: values.totalAmount,
                    paidAmount: values.paidAmount,
                    currency: values.currency,
                    paymentMethod: values.paymentMethod,
                    generalNotes: values.notes,
                })
            },
            dueDate: values.taskDate ? new Date(values.taskDate) as any : undefined,
            details: taskDetailsForFirestore, // Storing all form values
            attachments,
            airtableId: airtableRecordId,
            updatedAt: serverTimestamp(),
        };

        // await updateDoc(docRef, finalTaskData);
        
        toast({ title: 'تم الحفظ', description: 'تم إنشاء المهمة بنجاح.' });
        form.reset();
        // router.push('/dashboard');
        
    } catch (e:any) {
      toast({ title: 'خطأ', variant: 'destructive', description: e?.message || 'حدث خطأ غير متوقع' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight font-headline">إنشاء مهمة جديدة</h1>

      <Card>
        <CardHeader><CardTitle>👤 بيانات العميل</CardTitle></CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-10">

              <div className="grid md:grid-cols-2 gap-6">
                <FormField name="fullName" control={form.control} render={({ field }) => (
                  <FormItem><FormLabel>الاسم الكامل *</FormLabel><FormControl><Input {...field} placeholder="مثال: محمد أحمد" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField name="jobTitle" control={form.control} render={({ field }) => (
                  <FormItem><FormLabel>المسمى الوظيفي</FormLabel><FormControl><Input {...field} placeholder="مثال: مصمم جرافيك" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField name="phone" control={form.control} render={({ field }) => (
                  <FormItem><FormLabel>رقم الهاتف *</FormLabel><FormControl><Input {...field} inputMode="tel" placeholder="01XXXXXXXXX" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField name="email" control={form.control} render={({ field }) => (
                  <FormItem><FormLabel>البريد الإلكتروني</FormLabel><FormControl><Input {...field} type="email" placeholder="name@example.com" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField name="whatsapp" control={form.control} render={({ field }) => (
                  <FormItem><FormLabel>رقم الواتساب</FormLabel><FormControl><Input {...field} inputMode="tel" placeholder="01XXXXXXXXX" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField name="address" control={form.control} render={({ field }) => (
                  <FormItem><FormLabel>العنوان</FormLabel><FormControl><Input {...field} placeholder="المدينة / الدولة" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField name="education" control={form.control} render={({ field }) => (
                  <FormItem className="md:col-span-2"><FormLabel>المؤهل التعليمي</FormLabel><FormControl><Input {...field} placeholder="مثال: بكالوريوس تجارة - 2020" /></FormControl><FormMessage /></FormItem>
                )} />
              </div>

              {/* المهارات */}
              <Card className="border-dashed">
                <CardHeader><CardTitle>🧩 المهارات</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <FormField name="skillsText" control={form.control} render={({ field }) => (
                    <FormItem><FormLabel>مهارات (نص حر)</FormLabel><FormControl><Textarea {...field} placeholder="اكتب مهاراتك هنا..." className="resize-y" /></FormControl><FormMessage /></FormItem>
                  )} />
                  <div className="flex gap-2">
                    <Input value={newSkill} onChange={(e)=>setNewSkill(e.target.value)} placeholder="أضف مهارة منفصلة" />
                    <Button type="button" variant="secondary" onClick={()=>{ if(newSkill.trim()) { (skillAppend as any)(newSkill.trim()); setNewSkill(''); } }}>
                      <Plus className="w-4 h-4 mr-1" /> إضافة
                    </Button>
                  </div>
                  {skillFields.length>0 && (
                    <ul className="grid md:grid-cols-2 gap-2">
                      {skillFields.map((sf, idx)=>(
                        <li key={sf.id} className="flex items-center justify-between rounded-md border p-2">
                          <span className="truncate">{form.watch(`skillsList.${idx}`)}</span>
                          <Button type="button" variant="ghost" size="icon" onClick={()=>skillRemove(idx)}><Trash2 className="w-4 h-4" /></Button>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>

              {/* الخبرات */}
              <Card className="border-dashed">
                <CardHeader><CardTitle>💼 الخبرات العملية</CardTitle></CardHeader>
                <CardContent className="space-y-6">
                  <FormField name="experienceText" control={form.control} render={({ field }) => (
                    <FormItem><FormLabel>نص حر</FormLabel><FormControl><Textarea {...field} placeholder="لخص خبراتك هنا..." className="resize-y" /></FormControl><FormMessage /></FormItem>
                  )} />
                  <div className="space-y-6">
                    {expFields.map((item, index)=>(
                      <div key={item.id} className="rounded-lg border p-4 space-y-4">
                        <div className="grid md:grid-cols-2 gap-4">
                          <FormField name={`experienceList.${index}.companyName`} control={form.control} render={({ field }) => (
                            <FormItem><FormLabel>اسم الشركة *</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                          )} />
                          <FormField name={`experienceList.${index}.jobTitle`} control={form.control} render={({ field }) => (
                            <FormItem><FormLabel>المسمى الوظيفي *</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                          )} />
                          <FormField name={`experienceList.${index}.startMonth`} control={form.control} render={({ field }) => (
                            <FormItem><FormLabel>شهر البداية *</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl><SelectTrigger><SelectValue placeholder="اختر الشهر" /></SelectTrigger></FormControl>
                                <SelectContent>{MONTHS.map(m=><SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )} />
                          <FormField name={`experienceList.${index}.startYear`} control={form.control} render={({ field }) => (
                            <FormItem><FormLabel>سنة البداية *</FormLabel><FormControl><Input {...field} placeholder="YYYY" /></FormControl><FormMessage /></FormItem>
                          )} />
                          <FormField name={`experienceList.${index}.endMonth`} control={form.control} render={({ field }) => (
                            <FormItem><FormLabel>شهر النهاية</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value || ''}>
                                <FormControl><SelectTrigger><SelectValue placeholder="اختر الشهر" /></SelectTrigger></FormControl>
                                <SelectContent>{MONTHS.map(m=><SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )} />
                          <FormField name={`experienceList.${index}.endYear`} control={form.control} render={({ field }) => (
                            <FormItem><FormLabel>سنة النهاية</FormLabel><FormControl><Input {...field} placeholder="YYYY" /></FormControl><FormMessage /></FormItem>
                          )} />
                          <FormField name={`experienceList.${index}.isCurrent`} control={form.control} render={({ field }) => (
                            <FormItem className="flex items-center gap-2 pt-8">
                              <FormControl><Checkbox checked={field.value} onCheckedChange={v=>field.onChange(!!v)} /></FormControl>
                              <FormLabel>وظيفة حالية</FormLabel>
                              <FormMessage />
                            </FormItem>
                          )} />
                          <FormField name={`experienceList.${index}.notes`} control={form.control} render={({ field }) => (
                            <FormItem className="md:col-span-2"><FormLabel>ملاحظات</FormLabel><FormControl><Input {...field} placeholder="تفاصيل إضافية..." /></FormControl><FormMessage /></FormItem>
                          )} />
                        </div>
                        <div className="flex justify-end">
                          <Button type="button" variant="destructive" onClick={()=>expRemove(index)}><Trash2 className="w-4 h-4 mr-1" /> حذف الخبرة</Button>
                        </div>
                      </div>
                    ))}
                    <Button type="button" variant="secondary" onClick={() => expAppend({
                      companyName:'', jobTitle:'', startMonth:'', startYear:'', isCurrent:false, notes:'', endMonth: '', endYear: ''
                    })}><Plus className="w-4 h-4 mr-1" /> إضافة خبرة</Button>
                  </div>
                </CardContent>
              </Card>

              {/* تاريخ المهمة */}
              <div className="grid md:grid-cols-2 gap-6">
                <FormField name="taskDate" control={form.control} render={({ field }) => (
                  <FormItem><FormLabel>تاريخ المهمة *</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              </div>

              {/* الخدمات */}
              <Card className="border-dashed">
                <CardHeader><CardTitle>🛠️ الخدمات المطلوبة</CardTitle></CardHeader>
                <CardContent className="space-y-6">
                  {svcFields.map((item, index)=>(
                    <div key={item.id} className="rounded-lg border p-4 space-y-4">
                      <div className="grid md:grid-cols-3 gap-4">
                        <FormField name={`services.${index}.type`} control={form.control} render={({ field }) => (
                          <FormItem><FormLabel>نوع الخدمة *</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue placeholder="اختر نوع الخدمة" /></SelectTrigger></FormControl>
                              <SelectContent>{SERVICE_TYPES.map(s=><SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )} />
                        <FormField name={`services.${index}.language`} control={form.control} render={({ field }) => (
                          <FormItem><FormLabel>اللغة *</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue placeholder="اختر اللغة" /></SelectTrigger></FormControl>
                              <SelectContent>{LANGUAGES.map(l=><SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )} />
                        <FormField name={`services.${index}.delivery`} control={form.control} render={({ field }) => (
                          <FormItem><FormLabel>وقت التسليم *</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue placeholder="اختر مدة التسليم" /></SelectTrigger></FormControl>
                              <SelectContent>{DELIVERY_OPTIONS.map(d=><SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )} />
                      </div>
                      <FormField name={`services.${index}.notes`} control={form.control} render={({ field }) => (
                        <FormItem><FormLabel>ملاحظات الخدمة</FormLabel><FormControl><Input {...field} placeholder="اختياري" /></FormControl><FormMessage /></FormItem>
                      )} />
                      <div className="flex justify-end">
                        <Button type="button" variant="destructive" onClick={()=>svcRemove(index)}><Trash2 className="w-4 h-4 mr-1" /> حذف الخدمة</Button>
                      </div>
                    </div>
                  ))}
                  <Button type="button" variant="secondary" onClick={()=>svcAppend({ type: 'سيرة ذاتية (ATS)', language: 'عربي', delivery: '24 ساعة', notes: '' })}>
                    <Plus className="w-4 h-4 mr-1" /> إضافة خدمة
                  </Button>
                </CardContent>
              </Card>

              {/* التعيين */}
              <Card className="border-dashed">
                <CardHeader><CardTitle>👥 التعيين</CardTitle></CardHeader>
                <CardContent className="grid md:grid-cols-2 gap-6">
                  <FormField name="assignDesigner" control={form.control} render={({ field }) => (
                    <FormItem><FormLabel>المصمم *</FormLabel><FormControl><Input {...field} placeholder="اسم/ID المصمم" /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField name="assignModerator" control={form.control} render={({ field }) => (
                    <FormItem><FormLabel>المودريتور *</FormLabel><FormControl><Input {...field} placeholder="اسم/ID المودريتور" /></FormControl><FormMessage /></FormItem>
                  )} />
                </CardContent>
              </Card>

              {/* المالية */}
              <Card className="border-dashed">
                <CardHeader><CardTitle>💰 البيانات المالية</CardTitle></CardHeader>
                <CardContent className="grid md:grid-cols-3 gap-6">
                  <FormField name="totalAmount" control={form.control} render={({ field }) => (
                    <FormItem><FormLabel>المبلغ الإجمالي *</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField name="paidAmount" control={form.control} render={({ field }) => (
                    <FormItem><FormLabel>المبلغ المدفوع *</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormItem>
                    <FormLabel>المتبقي (حسابي)</FormLabel>
                    <FormControl><Input value={remaining} readOnly /></FormControl>
                    <FormDescription>الإجمالي - المدفوع</FormDescription>
                  </FormItem>
                  <FormField name="paymentMethod" control={form.control} render={({ field }) => (
                    <FormItem><FormLabel>طريقة الدفع *</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="اختر طريقة الدفع" /></SelectTrigger></FormControl>
                        <SelectContent>{PAYMENT_METHODS.map(p=><SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField name="currency" control={form.control} render={({ field }) => (
                    <FormItem><FormLabel>العملة</FormLabel><FormControl><Input {...field} readOnly /></FormControl></FormItem>
                  )} />
                </CardContent>
              </Card>

              {/* المرفقات */}
              <Card className="border-dashed">
                <CardHeader><CardTitle>📎 المرفقات</CardTitle></CardHeader>
                <CardContent className="grid md:grid-cols-2 gap-6">
                  {(['cvOld','certificates','images','payment1','payment2'] as const).map((name)=>(
                    <FormField key={name} name={name} control={form.control} render={({ field: { onChange, value, ...rest } }) => (
                      <FormItem>
                        <FormLabel>
                          {name==='cvOld'?'CV قديم':
                           name==='certificates'?'شهادات':
                           name==='images'?'صور شخصية':
                           name==='payment1'?'إيصال الدفع الأول':'إيصال الدفع الثاني'}
                        </FormLabel>
                        <FormControl>
                          <div className="relative">
                            <CloudUpload className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                            <Input type="file" multiple className="pl-10" {...rest} onChange={(e)=>onChange(e.target.files)} />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  ))}
                </CardContent>
              </Card>

              {/* ملاحظات عامة + أزرار */}
              <FormField name="notes" control={form.control} render={({ field }) => (
                <FormItem><FormLabel>📝 ملاحظات عامة</FormLabel><FormControl><Textarea {...field} placeholder="اكتب أي تفاصيل إضافية..." className="resize-y" /></FormControl><FormMessage /></FormItem>
              )} />

              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={()=>form.reset()} disabled={isSubmitting}>
                  <RotateCcw className="w-4 h-4 mr-1" /> إعادة تعيين
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'جاري الحفظ...' : 'حفظ المهمة'} {!isSubmitting && <Save className="w-4 h-4 ml-1" />}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
