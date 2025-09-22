

'use client';

import * as React from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useRouter } from 'next/navigation';
import { Save, RotateCcw, Plus, Trash2, CloudUpload } from 'lucide-react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';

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
import { db } from '@/lib/firebase';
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

const MONTHS = ['يناير', 'فبراير', 'مارس', 'إبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];


const normalizeDigits = (s: string) => {
  const ar = '٠١٢٣٤٥٦٧٨٩';
  const en = '0123456789';
  let out = s.replace(/٬/g, '').replace(/٫/g, '.');
  for (let i = 0; i < ar.length; i++) out = out.replace(new RegExp(ar[i], 'g'), en[i]);
  return out;
};

const phoneSchema = z.string()
  .trim()
  .transform((v) => normalizeDigits(v))
  .refine((v) => v.replace(/\D/g, '').length >= 10, { message: 'رقم الهاتف غير مكتمل (10 أرقام على الأقل).' });

const emailOptSchema = z.string().trim().optional().transform(v => v || undefined)
  .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), { message: 'صيغة بريد إلكتروني غير صحيحة.' });

const moneySchema = z.coerce.number().min(0, { message: 'يجب أن يكون رقمًا موجبًا أو صفر.' });

const experienceItemSchema = z.object({
  companyName: z.string().min(1, { message: 'اسم الشركة مطلوب.' }),
  jobTitle: z.string().min(1, { message: 'المسمى الوظيفي مطلوب.' }),
  startMonth: z.string().min(1, { message: 'شهر البداية مطلوب.' }),
  startYear: z.string().min(2, { message: 'سنة البداية مطلوبة.' }),
  endMonth: z.string().optional(),
  endYear: z.string().optional(),
  isCurrent: z.boolean().default(false),
  notes: z.string().optional(),
}).refine((obj) => {
  if (obj.isCurrent) return !obj.endMonth && !obj.endYear;
  return true;
}, { path: ['endMonth'], message: 'لو الخبرة حالية لا تُدخل تاريخ نهاية.' });

const serviceItemSchema = z.object({
  type: z.enum(SERVICE_TYPES),
  language: z.enum(LANGUAGES),
  delivery: z.enum(DELIVERY_OPTIONS),
  notes: z.string().optional(),
});

const fileSchema = z.any().optional();

const formSchema = z.object({
  // 1) بيانات العميل الأساسية
  fullName: z.string().trim().min(2, { message: 'الاسم الكامل مطلوب.' }),
  jobTitle: z.string().trim().optional(),
  phone: phoneSchema,
  email: emailOptSchema,
  whatsapp: z.string().trim().optional(),
  address: z.string().trim().optional(),
  education: z.string().trim().optional(),

  // مهارات
  skillsText: z.string().trim().optional(),
  skillsList: z.array(z.string().trim().min(1)).default([]),

  // خبرات
  experienceText: z.string().trim().optional(),
  experienceList: z.array(experienceItemSchema).default([]),

  // تاريخ المهمة
  taskDate: z.string().min(1, { message: 'تاريخ المهمة مطلوب.' }),

  // 2) الخدمات (متعددة)
  services: z.array(serviceItemSchema).min(1, { message: 'أضف خدمة واحدة على الأقل.' }),

  // 3) التعيين (بدون Firebase — نص/IDs عادية)
  assignDesigner: z.string().trim().min(1, { message: 'اختر المصمم.' }),
  assignModerator: z.string().trim().min(1, { message: 'اختر المودريتور.' }),

  // 4) الجزء المالي
  totalAmount: moneySchema,
  paidAmount: moneySchema,
  currency: z.literal('EGP').default('EGP'),
  paymentMethod: z.enum(PAYMENT_METHODS).default('instapay'),

  // 5) المرفقات
  cvOld: fileSchema,
  certificates: fileSchema,
  images: fileSchema,
  payment1: fileSchema,
  payment2: fileSchema,

  // 6) ملاحظات عامة
  notes: z.string().trim().optional(),
}).refine((vals) => vals.paidAmount <= vals.totalAmount, {
  path: ['paidAmount'],
  message: 'المدفوع لا يمكن أن يتجاوز الإجمالي.',
});

type FormValues = z.infer<typeof formSchema>;

export default function CreateTaskPage() {
  const { toast } = useToast();
  const router = useRouter();
  const { user } = useAuth();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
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
      taskDate: new Date().toISOString().slice(0, 10), // yyyy-mm-dd
      services: [{ type: 'سيرة ذاتية (ATS)', language: 'عربي', delivery: '24 ساعة', notes: '' }],
      assignDesigner: '',
      assignModerator: '',
      totalAmount: 0,
      paidAmount: 0,
      currency: 'EGP',
      paymentMethod: 'instapay',
      notes: '',
      cvOld: undefined,
      certificates: undefined,
      images: undefined,
      payment1: undefined,
      payment2: undefined,
    },
    mode: 'onChange',
  });

  const { fields: expFields, append: expAppend, remove: expRemove } = useFieldArray({
    control: form.control,
    name: 'experienceList',
  });

  const { fields: svcFields, append: svcAppend, remove: svcRemove } = useFieldArray({
    control: form.control,
    name: 'services',
  });

  const { fields: skillsFields, append: skillAppend, remove: skillRemove } = useFieldArray({
    control: form.control,
    name: 'skillsList',
  });

  const [newSkill, setNewSkill] = React.useState('');
  const onAddSkill = () => {
    const s = newSkill.trim();
    if (!s) return;
    skillAppend(s);
    setNewSkill('');
  };

  const total = form.watch('totalAmount') || 0;
  const paid = form.watch('paidAmount') || 0;
  const remaining = Math.max(0, Number(total) - Number(paid));

  const [isSubmitting, setIsSubmitting] = React.useState(false);

  async function onSubmit(values: FormValues) {
    if (!user) {
        toast({ title: 'خطأ', description: 'يجب تسجيل الدخول لإنشاء مهمة.', variant: 'destructive' });
        return;
    }
    
    setIsSubmitting(true);
    try {
        const { cvOld, certificates, images, payment1, payment2, ...details } = values;

        // This is a simplified task object for Firestore
        const docRef = await addDoc(collection(db, 'tasks'), {
            title: `مهمة جديدة لـ ${values.fullName}`,
            description: values.notes || '',
            priority: 'medium', // Default priority
            status: 'new', // Default status
            dueDate: values.taskDate ? new Date(values.taskDate) : null,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            creator: {
                uid: user.uid,
                name: user.displayName || 'Unknown',
                role: user.role,
            },
            assignees: {
                moderatorId: values.assignModerator,
                designerId: values.assignDesigner,
            },
            client: {
                name: values.fullName,
                phone: values.phone,
                email: values.email,
            },
            details: details, // Store the rest of the form data
            // attachments will be handled separately after upload
        });

        const taskId = docRef.id;

        // Create a FormData object to send to the Airtable/Cloudinary API route
        const fd = new FormData();
        fd.append('taskId', taskId); // Pass taskId to backend
        fd.append('clientName', values.fullName);
        fd.append('phone', values.phone);
        fd.append('service', values.services.map(s => s.type).join(', '));
        fd.append('language', values.services.map(s => s.language).join(', '));
        fd.append('deliveryDuration', values.services.map(s => s.delivery).join(', '));
        fd.append('paymentMethod', values.paymentMethod);
        fd.append('notes', JSON.stringify({
            general: values.notes,
            education: values.education,
            skills: values.skillsText,
            experience: values.experienceText,
        }));

        // Append files
        const fileFields: Array<keyof FormValues> = ['cvOld', 'certificates', 'images', 'payment1', 'payment2'];
        fileFields.forEach(fieldName => {
            const fileList = values[fieldName] as FileList | undefined;
            if (fileList) {
                Array.from(fileList).forEach(file => {
                    // We append with a subfolder-like name to distinguish on the backend
                    fd.append(`${String(fieldName)}`, file, file.name);
                });
            }
        });


        const res = await fetch('/api/create-task', { method: 'POST', body: fd });
        const data = await res.json();

        if (!res.ok || !data?.ok) {
            throw new Error(data?.error || 'فشل إنشاء المهمة في Airtable.');
        }

        toast({ title: 'تم الحفظ', description: 'تم إنشاء المهمة بنجاح.' });
        form.reset();
        router.push('/dashboard');
        
    } catch (err: any) {
        console.error('Submit Error:', err);
        toast({
            title: 'خطأ',
            description: err?.message || 'حدث خطأ غير متوقع.',
            variant: 'destructive',
        });
    } finally {
        setIsSubmitting(false);
    }
}


  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight font-headline">إنشاء مهمة جديدة</h1>

      {/* بيانات العميل */}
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
                  <FormItem><FormLabel>المسمى الوظيفي</FormLabel><FormControl><Input {...field} value={field.value ?? ''} placeholder="مثال: مصمم جرافيك" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField name="phone" control={form.control} render={({ field }) => (
                  <FormItem><FormLabel>رقم الهاتف *</FormLabel><FormControl><Input {...field} placeholder="01XXXXXXXXX" inputMode="tel" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField name="email" control={form.control} render={({ field }) => (
                  <FormItem><FormLabel>البريد الإلكتروني</FormLabel><FormControl><Input {...field} value={field.value ?? ''} type="email" placeholder="name@example.com" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField name="whatsapp" control={form.control} render={({ field }) => (
                  <FormItem><FormLabel>رقم الواتساب (اختياري)</FormLabel><FormControl><Input {...field} value={field.value ?? ''} placeholder="01XXXXXXXXX" inputMode="tel" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField name="address" control={form.control} render={({ field }) => (
                  <FormItem><FormLabel>العنوان</FormLabel><FormControl><Input {...field} value={field.value ?? ''} placeholder="المدينة / الدولة" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField name="education" control={form.control} render={({ field }) => (
                  <FormItem className="md:col-span-2"><FormLabel>المؤهل التعليمي</FormLabel><FormControl><Input {...field} value={field.value ?? ''} placeholder="مثال: بكالوريوس تجارة - 2020" /></FormControl><FormMessage /></FormItem>
                )} />
              </div>

              {/* مهارات */}
              <Card className="border-dashed">
                <CardHeader><CardTitle>🧩 المهارات</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <FormField name="skillsText" control={form.control} render={({ field }) => (
                    <FormItem>
                      <FormLabel>مهارات (نص حر)</FormLabel>
                      <FormControl><Textarea {...field} value={field.value ?? ''} placeholder="اكتب مهاراتك هنا..." className="resize-y" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <div className="flex gap-2">
                    <Input value={newSkill} onChange={(e) => setNewSkill(e.target.value)} placeholder="أضف مهارة منفصلة" />
                    <Button type="button" variant="secondary" onClick={onAddSkill}><Plus className="w-4 h-4 mr-1" /> إضافة</Button>
                  </div>

                  {skillsFields.length > 0 && (
                    <ul className="grid md:grid-cols-2 gap-2">
                      {skillsFields.map((sf, idx) => (
                        <li key={sf.id} className="flex items-center justify-between rounded-md border p-2">
                          <span className="truncate">{form.watch(`skillsList.${idx}`)}</span>
                          <Button type="button" variant="ghost" size="icon" onClick={() => skillRemove(idx)}><Trash2 className="w-4 h-4" /></Button>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>

              {/* خبرات */}
              <Card className="border-dashed">
                <CardHeader><CardTitle>💼 الخبرات العملية</CardTitle></CardHeader>
                <CardContent className="space-y-6">
                  <FormField name="experienceText" control={form.control} render={({ field }) => (
                    <FormItem>
                      <FormLabel>نص حر</FormLabel>
                      <FormControl><Textarea {...field} value={field.value ?? ''} placeholder="لخص خبراتك هنا..." className="resize-y" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <div className="space-y-6">
                    {expFields.map((item, index) => (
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
                                <SelectContent>{MONTHS.map((m) => (<SelectItem key={m} value={m}>{m}</SelectItem>))}</SelectContent>
                              </Select>
                            <FormMessage /></FormItem>
                          )} />
                          <FormField name={`experienceList.${index}.startYear`} control={form.control} render={({ field }) => (
                            <FormItem><FormLabel>سنة البداية *</FormLabel><FormControl><Input {...field} placeholder="YYYY" /></FormControl><FormMessage /></FormItem>
                          )} />
                          <FormField name={`experienceList.${index}.endMonth`} control={form.control} render={({ field }) => (
                            <FormItem><FormLabel>شهر النهاية</FormLabel>
                             <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl><SelectTrigger placeholder="اختر الشهر"><SelectValue placeholder="اختر الشهر" /></SelectTrigger></FormControl>
                                <SelectContent>
                                    {MONTHS.map((m) => (<SelectItem key={m} value={m}>{m}</SelectItem>))}
                                </SelectContent>
                              </Select>
                            <FormMessage /></FormItem>
                          )} />
                          <FormField name={`experienceList.${index}.endYear`} control={form.control} render={({ field }) => (
                            <FormItem><FormLabel>سنة النهاية</FormLabel><FormControl><Input {...field} value={field.value ?? ''} placeholder="YYYY" /></FormControl><FormMessage /></FormItem>
                          )} />
                          <FormField name={`experienceList.${index}.isCurrent`} control={form.control} render={({ field }) => (
                            <FormItem className="flex items-center gap-2 pt-8">
                              <FormControl>
                                <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(!!v)} />
                              </FormControl>
                              <FormLabel>وظيفة حالية</FormLabel>
                              <FormMessage />
                            </FormItem>
                          )} />
                          <FormField name={`experienceList.${index}.notes`} control={form.control} render={({ field }) => (
                            <FormItem className="md:col-span-2">
                              <FormLabel>ملاحظات</FormLabel>
                              <FormControl><Input {...field} value={field.value ?? ''} placeholder="تفاصيل إضافية..." /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )} />
                        </div>
                        <div className="flex justify-end">
                          <Button type="button" variant="destructive" onClick={() => expRemove(index)}>
                            <Trash2 className="w-4 h-4 mr-1" /> حذف الخبرة
                          </Button>
                        </div>
                      </div>
                    ))}
                    <Button type="button" variant="secondary" onClick={() => expAppend({
                      companyName: '', jobTitle: '', startMonth: '', startYear: '',
                      endMonth: '', endYear: '', isCurrent: false, notes: '',
                    })}>
                      <Plus className="w-4 h-4 mr-1" /> إضافة خبرة
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* تاريخ المهمة */}
              <div className="grid md:grid-cols-2 gap-6">
                <FormField name="taskDate" control={form.control} render={({ field }) => (
                  <FormItem>
                    <FormLabel>تاريخ المهمة *</FormLabel>
                    <FormControl><Input type="date" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              {/* الخدمات */}
              <Card className="border-dashed">
                <CardHeader><CardTitle>🛠️ الخدمات المطلوبة</CardTitle></CardHeader>
                <CardContent className="space-y-6">
                  {svcFields.map((item, index) => (
                    <div key={item.id} className="rounded-lg border p-4 space-y-4">
                      <div className="grid md:grid-cols-3 gap-4">
                        <FormField name={`services.${index}.type`} control={form.control} render={({ field }) => (
                          <FormItem>
                            <FormLabel>نوع الخدمة *</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue placeholder="اختر نوع الخدمة" /></SelectTrigger></FormControl>
                              <SelectContent>{SERVICE_TYPES.map((s) => (<SelectItem key={s} value={s}>{s}</SelectItem>))}</SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )} />
                        <FormField name={`services.${index}.language`} control={form.control} render={({ field }) => (
                          <FormItem>
                            <FormLabel>اللغة *</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue placeholder="اختر اللغة" /></SelectTrigger></FormControl>
                              <SelectContent>{LANGUAGES.map((l) => (<SelectItem key={l} value={l}>{l}</SelectItem>))}</SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )} />
                        <FormField name={`services.${index}.delivery`} control={form.control} render={({ field }) => (
                          <FormItem>
                            <FormLabel>وقت التسليم *</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue placeholder="اختر مدة التسليم" /></SelectTrigger></FormControl>
                              <SelectContent>{DELIVERY_OPTIONS.map((d) => (<SelectItem key={d} value={d}>{d}</SelectItem>))}</SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )} />
                      </div>
                      <FormField name={`services.${index}.notes`} control={form.control} render={({ field }) => (
                        <FormItem>
                          <FormLabel>ملاحظات الخدمة</FormLabel>
                          <FormControl><Input {...field} value={field.value ?? ''} placeholder="اختياري" /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <div className="flex justify-end">
                        <Button type="button" variant="destructive" onClick={() => svcRemove(index)}>
                          <Trash2 className="w-4 h-4 mr-1" /> حذف الخدمة
                        </Button>
                      </div>
                    </div>
                  ))}
                  <Button type="button" variant="secondary" onClick={() => svcAppend({ type: 'سيرة ذاتية (ATS)', language: 'عربي', delivery: '24 ساعة', notes: '' })}>
                    <Plus className="w-4 h-4 mr-1" /> إضافة خدمة
                  </Button>
                </CardContent>
              </Card>

              {/* التعيين */}
              <Card className="border-dashed">
                <CardHeader><CardTitle>👥 التعيين</CardTitle></CardHeader>
                <CardContent className="grid md:grid-cols-2 gap-6">
                  <FormField name="assignDesigner" control={form.control} render={({ field }) => (
                    <FormItem><FormLabel>المصمم *</FormLabel><FormControl><Input {...field} placeholder="اكتب اسم/ID المصمم" /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField name="assignModerator" control={form.control} render={({ field }) => (
                    <FormItem><FormLabel>المودريتور *</FormLabel><FormControl><Input {...field} placeholder="اكتب اسم/ID المودريتور" /></FormControl><FormMessage /></FormItem>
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
                    <FormLabel>المتبقي (يُحسب تلقائيًا)</FormLabel>
                    <FormControl><Input value={remaining} readOnly /></FormControl>
                    <FormDescription>الإجمالي - المدفوع</FormDescription>
                  </FormItem>

                  <FormField name="paymentMethod" control={form.control} render={({ field }) => (
                    <FormItem>
                      <FormLabel>طريقة الدفع *</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="اختر طريقة الدفع" /></SelectTrigger></FormControl>
                        <SelectContent>{PAYMENT_METHODS.map(p => (<SelectItem key={p} value={p}>{p}</SelectItem>))}</SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField name="currency" control={form.control} render={({ field }) => (
                    <FormItem>
                      <FormLabel>العملة</FormLabel>
                      <FormControl><Input {...field} readOnly /></FormControl>
                    </FormItem>
                  )} />
                </CardContent>
              </Card>

              {/* المرفقات */}
              <Card className="border-dashed">
                <CardHeader><CardTitle>📎 المرفقات</CardTitle></CardHeader>
                <CardContent className="grid md:grid-cols-2 gap-6">
                  <FormField name="cvOld" control={form.control} render={({ field: { onChange, value, ...rest } }) => (
                    <FormItem>
                      <FormLabel>CV قديم</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <CloudUpload className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                          <Input type="file" multiple className="pl-10" {...rest} onChange={(e) => onChange(e.target.files)} />
                        </div>
                      </FormControl>
                      <FormDescription>ملف واحد أو أكثر (PDF/Docx/صور)</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField name="certificates" control={form.control} render={({ field: { onChange, value, ...rest } }) => (
                    <FormItem>
                      <FormLabel>شهادات</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <CloudUpload className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                          <Input type="file" multiple className="pl-10" {...rest} onChange={(e) => onChange(e.target.files)} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField name="images" control={form.control} render={({ field: { onChange, value, ...rest } }) => (
                    <FormItem>
                      <FormLabel>صور</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <CloudUpload className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                          <Input type="file" multiple className="pl-10" {...rest} onChange={(e) => onChange(e.target.files)} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField name="payment1" control={form.control} render={({ field: { onChange, value, ...rest } }) => (
                    <FormItem>
                      <FormLabel>إيصال الدفع الأول</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <CloudUpload className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                          <Input type="file" multiple className="pl-10" {...rest} onChange={(e) => onChange(e.target.files)} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField name="payment2" control={form.control} render={({ field: { onChange, value, ...rest } }) => (
                    <FormItem>
                      <FormLabel>إيصال الدفع الثاني</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <CloudUpload className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                          <Input type="file" multiple className="pl-10" {...rest} onChange={(e) => onChange(e.target.files)} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </CardContent>
              </Card>

              {/* ملاحظات عامة + أزرار */}
              <FormField name="notes" control={form.control} render={({ field }) => (
                <FormItem>
                  <FormLabel>📝 ملاحظات عامة</FormLabel>
                  <FormControl><Textarea {...field} value={field.value ?? ''} placeholder="اكتب أي تفاصيل إضافية..." className="resize-y" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => form.reset()} disabled={isSubmitting}>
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

    