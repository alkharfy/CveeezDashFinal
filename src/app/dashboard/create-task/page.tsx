'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { collection, addDoc, serverTimestamp, getDocs, query, where } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage, auth } from '@/lib/firebase';
import { useAuth } from '@/hooks/use-auth';

import { Button } from '@/components/ui/button';
import {
  Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import {
  CloudUpload, Save, RotateCcw, Plus, Trash2, X,
} from 'lucide-react';
import type { User, UserRole } from '@/lib/types';


const SERVICE_TYPES = [
  'سيرة ذاتية (ATS)',
  'سيرة ذاتية (Standard)',
  'تحسين بروفايل لينكدإن',
  'سيرة ذاتية بنمط Europass',
  'بورتفوليو أعمال',
  'التقديم على 1000 وظيفة',
  'تعديل/تحسين السيرة',
  'سيرة ذاتية بنمط الخليج',
];

const LANGUAGES = ['عربي','إنجليزي','ثنائي (ع+E)','فرنسي','ألماني','صيني','ياباني','روسي','برتغالي'];
const DELIVERY_OPTIONS = ['3 ساعات','6 ساعات','12 ساعة','24 ساعة','48 ساعة','72 ساعة'];
const PAYMENT_METHODS = [
  'instapay',
  'فودفون كاش 1065236963',
  'فودفون كاش 01029010778',
  'Payment request paysky',
  'لينك دفع كاشير',
  'تحويله بنكيه',
];

const MONTHS = [
  'يناير','فبراير','مارس','أبريل','مايو','يونيو',
  'يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر',
];

// ============== Schemas ==============
const experienceItemSchema = z.object({
  companyName: z.string().optional(),
  jobTitle: z.string().optional(),
  startMonth: z.string().optional(),
  startYear: z.string().optional(),
  endMonth: z.string().optional().nullable(),
  endYear: z.string().optional().nullable(),
  isCurrent: z.boolean().default(false),
  notes: z.string().optional(),
});

const serviceItemSchema = z.object({
  type: z.string().min(1, { message: 'اختر نوع الخدمة.' }),
  language: z.string().min(1, { message: 'اختر اللغة.' }),
  delivery: z.string().min(1, { message: 'اختر مدة التسليم.' }),
  notes: z.string().optional(),
});

const formSchema = z.object({
  // عميل
  clientName: z.string().min(2, { message: 'يجب إدخال اسم العميل.' }),
  jobTitle: z.string().optional(),
  phone: z.string().min(6, { message: 'أدخل رقم هاتف صحيح.' }),
  email: z.string().email({ message: 'صيغة بريد غير صحيحة.' }).optional().or(z.literal('')),
  whatsapp: z.string().optional(),
  address: z.string().optional(),
  education: z.string().optional(),

  // مهارات
  skillsText: z.string().optional(),
  skillsList: z.array(z.string()).default([]),

  // خبرات
  experienceText: z.string().optional(),
  experienceList: z.array(experienceItemSchema).min(1, { message: 'أضف خبرة أو اترك الافتراضي.' }),

  // تاريخ المهمة
  taskDate: z.string().min(1, { message: 'اختر تاريخ المهمة.' }),

  // خدمات
  services: z.array(serviceItemSchema).min(1, { message: 'أضف خدمة واحدة على الأقل.' }),

  // تعيين
  designerUid: z.string().min(1, { message: 'اختر المصمم.' }),
  moderatorUid: z.string().min(1, { message: 'اختر المودريتور.' }),

  // مالي
  totalAmount: z.coerce.number().min(0),
  paidAmount: z.coerce.number().min(0),
  remaining: z.coerce.number().min(0),
  paymentMethod: z.string().min(1, { message: 'اختر طريقة الدفع.' }),
  currency: z.literal('EGP'),

  // ملاحظات عامة
  notes: z.string().optional(),

  // ملفات مصنّفة
  cvOld: z.custom<FileList>().optional(),
  certificates: z.custom<FileList>().optional(),
  images: z.custom<FileList>().optional(),
  payment1: z.custom<FileList>().optional(),
  payment2: z.custom<FileList>().optional(),
});

type FormValues = z.infer<typeof formSchema>;

type TeamUser = { uid: string; displayName?: string; email?: string, role: UserRole };

// ============== Component ==============
export default function CreateTaskPage() {
  const { user } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const today = new Date();
  const defaultDate = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      clientName: '',
      jobTitle: '',
      phone: '',
      email: '',
      whatsapp: '',
      address: '',
      education: '',
      skillsText: '',
      skillsList: [],
      experienceText: '',
      experienceList: [{
        companyName: '', jobTitle: '', startMonth: '', startYear: '', endMonth: '', endYear: '', isCurrent: false, notes: '',
      }],
      taskDate: defaultDate,
      services: [{ type: SERVICE_TYPES[0], language: LANGUAGES[0], delivery: DELIVERY_OPTIONS[3], notes: '' }],
      designerUid: '',
      moderatorUid: '',
      totalAmount: 0,
      paidAmount: 0,
      remaining: 0,
      paymentMethod: PAYMENT_METHODS[0],
      currency: 'EGP',
      notes: '',
    },
    mode: 'onBlur',
  });

  const { control, watch, setValue, handleSubmit, reset, formState: { isSubmitting, errors } } = form;

  const servicesFA = useFieldArray({ control, name: 'services' });
  const expFA = useFieldArray({ control, name: 'experienceList' });

  const skillsList = watch('skillsList');
  const [skillDraft, setSkillDraft] = React.useState('');
  const addSkill = () => {
    const s = skillDraft.trim();
    if (!s) return;
    setValue('skillsList', [...skillsList, s], { shouldDirty: true });
    setSkillDraft('');
  };
  const removeSkillAt = (idx: number) => {
    setValue('skillsList', skillsList.filter((_, i) => i !== idx), { shouldDirty: true });
  };

  const total = watch('totalAmount');
  const paid = watch('paidAmount');
  React.useEffect(() => {
    const r = Math.max((Number(total) || 0) - (Number(paid) || 0), 0);
    setValue('remaining', r, { shouldDirty: true });
  }, [total, paid, setValue]);

  const [designers, setDesigners] = React.useState<TeamUser[]>([]);
  const [moderators, setModerators] = React.useState<TeamUser[]>([]);
  React.useEffect(() => {
    const fetchUsers = async () => {
        try {
            const usersRef = collection(db, 'users');
            const designerQuery = query(usersRef, where('role', '==', 'designer'));
            const moderatorQuery = query(usersRef, where('role', '==', 'moderator'));

            const designerSnapshot = await getDocs(designerQuery);
            const designersData = designerSnapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as TeamUser));
            setDesigners(designersData);

            const moderatorSnapshot = await getDocs(moderatorQuery);
            const moderatorsData = moderatorSnapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as TeamUser));
            setModerators(moderatorsData);
        } catch (error) {
            console.error("Error fetching users:", error);
            toast({
                title: "Failed to load team members",
                description: "Could not fetch designers and moderators.",
                variant: "destructive"
            });
        }
    };
    fetchUsers();
  }, [toast]);

  async function uploadFile(file: File, taskId: string, category: string): Promise<string> {
    const filePath = `tasks/${taskId}/${category}/${Date.now()}_${file.name}`;
    const fileRef = ref(storage, filePath);
    await uploadBytes(fileRef, file);
    return getDownloadURL(fileRef);
  }

  async function onSubmit(values: FormValues) {
    if (!user) {
        toast({ title: 'Authentication Error', description: 'You must be logged in to create a task.', variant: 'destructive' });
        return;
    }

    try {
      const docRef = await addDoc(collection(db, "tasks"), {
        title: `Task for ${values.clientName}`,
        description: values.notes,
        priority: 'medium',
        status: 'new',
        dueDate: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        creator: {
          uid: user.uid,
          name: user.displayName,
          role: user.role,
        },
        assignees: {
          designerId: values.designerUid,
          moderatorId: values.moderatorUid,
        },
        client: {
          name: values.clientName,
          phone: values.phone,
          email: values.email,
        },
        details: {
          ...values,
        },
        attachments: [],
      });

      const taskId = docRef.id;
      const attachmentUrls: { category: string, url: string, name: string }[] = [];

      const uploadFilesForCategory = async (files: FileList | undefined | null, category: string) => {
        if (!files) return;
        for (const file of Array.from(files)) {
          const url = await uploadFile(file, taskId, category);
          attachmentUrls.push({ category, url, name: file.name });
        }
      };

      await Promise.all([
          uploadFilesForCategory(values.cvOld, 'old_cv'),
          uploadFilesForCategory(values.certificates, 'certificates'),
          uploadFilesForCategory(values.images, 'images'),
          uploadFilesForCategory(values.payment1, 'payment1'),
          uploadFilesForCategory(values.payment2, 'payment2'),
      ]);

      toast({ title: 'نجاح!', description: 'تم إنشاء المهمة الجديدة بنجاح.' });
      reset();
      router.push('/dashboard');

    } catch (err: any) {
      console.error(err);
      toast({
        title: 'خطأ في إنشاء المهمة',
        description: err?.message || 'حدث خطأ غير متوقع.',
        variant: 'destructive',
      });
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight font-headline">إنشاء مهمة جديدة</h1>

      <Card>
        <CardHeader><CardTitle>👤 بيانات العميل</CardTitle></CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-10">
              <div className="grid md:grid-cols-2 gap-6">
                <FormField control={control} name="clientName" render={({ field }) => (
                  <FormItem>
                    <FormLabel>الاسم الكامل *</FormLabel>
                    <FormControl><Input placeholder="مثال: محمد أحمد" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={control} name="jobTitle" render={({ field }) => (
                  <FormItem>
                    <FormLabel>المسمى الوظيفي</FormLabel>
                    <FormControl><Input placeholder="مثال: مصمم جرافيك" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={control} name="phone" render={({ field }) => (
                  <FormItem>
                    <FormLabel>رقم الهاتف *</FormLabel>
                    <FormControl><Input placeholder="مثال: 01012345678" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={control} name="email" render={({ field }) => (
                  <FormItem>
                    <FormLabel>البريد الإلكتروني</FormLabel>
                    <FormControl><Input placeholder="example@email.com" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={control} name="whatsapp" render={({ field }) => (
                  <FormItem>
                    <FormLabel>رقم الواتساب (اختياري)</FormLabel>
                    <FormControl><Input placeholder="+2010..." {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={control} name="address" render={({ field }) => (
                  <FormItem>
                    <FormLabel>العنوان</FormLabel>
                    <FormControl><Input placeholder="المدينة / الدولة" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={control} name="education" render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel>المؤهل التعليمي</FormLabel>
                    <FormControl><Textarea placeholder="بكالوريوس ... / دبلومة ..." className="resize-y" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              {/* المهارات */}
              <Card className="border-dashed">
                <CardHeader><CardTitle>🧩 المهارات</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <FormField control={control} name="skillsText" render={({ field }) => (
                    <FormItem>
                      <FormLabel>المهارات (نص حر)</FormLabel>
                      <FormControl><Textarea placeholder="اكتب المهارات كوصف عام..." className="resize-y" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <div className="grid md:grid-cols-3 gap-3">
                    <div className="md:col-span-2">
                      <Input
                        placeholder="أضف مهارة منفصلة (Enter لإضافة)"
                        value={skillDraft}
                        onChange={(e) => setSkillDraft(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); } }}
                      />
                    </div>
                    <div className="flex md:justify-end">
                      <Button type="button" variant="outline" onClick={addSkill}>
                        <Plus className="mr-2 h-4 w-4" /> إضافة مهارة
                      </Button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {skillsList.map((s, i) => (
                      <span key={`${s}-${i}`} className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm">
                        {s}
                        <button type="button" onClick={() => removeSkillAt(i)} className="opacity-70 hover:opacity-100">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    ))}
                    {!skillsList.length && <span className="text-sm text-muted-foreground">لا توجد مهارات منفصلة بعد.</span>}
                  </div>
                </CardContent>
              </Card>

              {/* الخبرات */}
              <Card className="border-dashed">
                <CardHeader><CardTitle>🏢 الخبرات العملية</CardTitle></CardHeader>
                <CardContent className="space-y-6">
                  <FormField control={control} name="experienceText" render={({ field }) => (
                    <FormItem>
                      <FormLabel>الخبرات (نص حر)</FormLabel>
                      <FormControl><Textarea placeholder="اكتب ملخص خبراتك بشكل حر..." className="resize-y" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />

                  {expFA.fields.map((f, index) => (
                    <div key={f.id} className="rounded-lg border p-4 space-y-4">
                      <div className="grid md:grid-cols-2 gap-4">
                        <FormField control={control} name={`experienceList.${index}.companyName`} render={({ field }) => (
                          <FormItem><FormLabel>اسم الشركة</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                        <FormField control={control} name={`experienceList.${index}.jobTitle`} render={({ field }) => (
                          <FormItem><FormLabel>المسمى الوظيفي</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                      </div>

                      <div className="grid md:grid-cols-4 gap-4">
                        <FormField control={control} name={`experienceList.${index}.startMonth`} render={({ field }) => (
                          <FormItem>
                            <FormLabel>شهر البداية</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger></FormControl>
                              <SelectContent>{MONTHS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )} />
                        <FormField control={control} name={`experienceList.${index}.startYear`} render={({ field }) => (
                          <FormItem><FormLabel>سنة البداية</FormLabel><FormControl><Input placeholder="مثال: 2022" {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                        <FormField control={control} name={`experienceList.${index}.endMonth`} render={({ field }) => (
                          <FormItem>
                            <FormLabel>شهر النهاية</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value || ''}>
                                <FormControl>
                                    <SelectTrigger>
                                        <SelectValue placeholder="—" />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {MONTHS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )} />
                        <FormField control={control} name={`experienceList.${index}.endYear`} render={({ field }) => (
                          <FormItem><FormLabel>سنة النهاية</FormLabel><FormControl><Input placeholder="مثال: 2023" {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                      </div>

                      <div className="grid md:grid-cols-1 gap-4">
                        <Controller
                          control={control}
                          name={`experienceList.${index}.isCurrent`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>هل الوظيفة الحالية؟</FormLabel>
                              <div className="flex items-center gap-3">
                                <input
                                  type="checkbox"
                                  className="h-4 w-4"
                                  checked={!!field.value}
                                  onChange={(e) => field.onChange(e.target.checked)}
                                />
                                <FormDescription>لو محددة كحالية، ممكن تسيب النهاية فاضية.</FormDescription>
                              </div>
                            </FormItem>
                          )}
                        />
                        <FormField control={control} name={`experienceList.${index}.notes`} render={({ field }) => (
                          <FormItem>
                            <FormLabel>ملاحظات على الخبرة</FormLabel>
                            <FormControl><Textarea className="resize-y" {...field} /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )} />
                      </div>

                      <div className="flex justify-end">
                        <Button type="button" variant="ghost" className="text-red-600" onClick={() => expFA.remove(index)}>
                          <Trash2 className="mr-2 h-4 w-4" /> حذف الخبرة
                        </Button>
                      </div>
                    </div>
                  ))}

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => expFA.append({
                      companyName: '', jobTitle: '', startMonth: '', startYear: '', endMonth: '', endYear: '', isCurrent: false, notes: '',
                    })}
                  >
                    <Plus className="mr-2 h-4 w-4" /> إضافة خبرة
                  </Button>
                </CardContent>
              </Card>

              {/* تاريخ المهمة */}
              <Card className="border-dashed">
                <CardHeader><CardTitle>🗓️ تاريخ المهمة</CardTitle></CardHeader>
                <CardContent>
                  <FormField control={control} name="taskDate" render={({ field }) => (
                    <FormItem className="max-w-xs">
                      <FormLabel>تاريخ المهمة</FormLabel>
                      <FormControl><Input type="date" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </CardContent>
              </Card>

              {/* الخدمات */}
              <Card className="border-dashed">
                <CardHeader><CardTitle>🛠️ الخدمات المطلوبة</CardTitle></CardHeader>
                <CardContent className="space-y-6">
                  {servicesFA.fields.map((f, index) => (
                    <div key={f.id} className="rounded-lg border p-4 space-y-4">
                      <div className="grid md:grid-cols-3 gap-4">
                        <FormField control={control} name={`services.${index}.type`} render={({ field }) => (
                          <FormItem>
                            <FormLabel>نوع الخدمة</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue placeholder="اختر نوع الخدمة" /></SelectTrigger></FormControl>
                              <SelectContent>{SERVICE_TYPES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )} />
                        <FormField control={control} name={`services.${index}.language`} render={({ field }) => (
                          <FormItem>
                            <FormLabel>اللغة</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue placeholder="اختر اللغة" /></SelectTrigger></FormControl>
                              <SelectContent>{LANGUAGES.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )} />
                        <FormField control={control} name={`services.${index}.delivery`} render={({ field }) => (
                          <FormItem>
                            <FormLabel>مدة التسليم</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue placeholder="اختر المدة" /></SelectTrigger></FormControl>
                              <SelectContent>{DELIVERY_OPTIONS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )} />
                      </div>
                      <FormField control={control} name={`services.${index}.notes`} render={({ field }) => (
                        <FormItem>
                          <FormLabel>ملاحظات على الخدمة</FormLabel>
                          <FormControl><Textarea className="resize-y" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <div className="flex justify-end">
                        <Button type="button" variant="ghost" className="text-red-600" onClick={() => servicesFA.remove(index)}>
                          <Trash2 className="mr-2 h-4 w-4" /> حذف الخدمة
                        </Button>
                      </div>
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => servicesFA.append({ type: SERVICE_TYPES[0], language: LANGUAGES[0], delivery: DELIVERY_OPTIONS[3], notes: '' })}
                  >
                    <Plus className="mr-2 h-4 w-4" /> إضافة خدمة
                  </Button>
                </CardContent>
              </Card>

              {/* التعيين */}
              <Card className="border-dashed">
                <CardHeader><CardTitle>👥 التعيين</CardTitle></CardHeader>
                <CardContent className="grid md:grid-cols-2 gap-6">
                  <FormField control={control} name="designerUid" render={({ field }) => (
                      <FormItem>
                        <FormLabel>المصمم *</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl><SelectTrigger><SelectValue placeholder="اختر المصمم" /></SelectTrigger></FormControl>
                          <SelectContent>
                            {designers.map(u => (
                              <SelectItem key={u.uid} value={u.uid}>{u.displayName || u.email || u.uid}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                  <FormField control={control} name="moderatorUid" render={({ field }) => (
                      <FormItem>
                        <FormLabel>المودريتور *</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl><SelectTrigger><SelectValue placeholder="اختر المودريتور" /></SelectTrigger></FormControl>
                          <SelectContent>
                            {moderators.map(u => (
                              <SelectItem key={u.uid} value={u.uid}>{u.displayName || u.email || u.uid}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                </CardContent>
              </Card>

              {/* الجزء المالي */}
              <Card className="border-dashed">
                <CardHeader><CardTitle>💰 الجزء المالي</CardTitle></CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-3 gap-6">
                    <FormField control={control} name="totalAmount" render={({ field }) => (
                      <FormItem>
                        <FormLabel>المبلغ الإجمالي *</FormLabel>
                        <FormControl><Input type="number" min={0} {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={control} name="paidAmount" render={({ field }) => (
                      <FormItem>
                        <FormLabel>المبلغ المدفوع *</FormLabel>
                        <FormControl><Input type="number" min={0} {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={control} name="remaining" render={({ field }) => (
                      <FormItem>
                        <FormLabel>المبلغ المتبقي</FormLabel>
                        <FormControl><Input type="number" min={0} {...field} disabled /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <div className="grid md:grid-cols-2 gap-6 mt-4">
                    <FormField control={control} name="paymentMethod" render={({ field }) => (
                      <FormItem>
                        <FormLabel>طريقة الدفع</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl><SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger></FormControl>
                          <SelectContent>
                            {PAYMENT_METHODS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={control} name="currency" render={({ field }) => (
                      <FormItem>
                        <FormLabel>العملة</FormLabel>
                        <FormControl><Input {...field} disabled /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                </CardContent>
              </Card>

              {/* المرفقات */}
              <Card className="border-dashed">
                <CardHeader><CardTitle>📎 المرفقات</CardTitle></CardHeader>
                <CardContent className="grid md:grid-cols-2 gap-6">
                  {(['cvOld', 'certificates', 'images', 'payment1', 'payment2'] as const).map((fieldName) => (
                      <FormField
                          key={fieldName}
                          control={control}
                          name={fieldName}
                          render={({ field: { onChange, value, ...rest } }) => (
                              <FormItem>
                                  <FormLabel>{fieldName.replace(/([A-Z])/g, ' $1')}</FormLabel>
                                  <FormControl>
                                      <div className="relative">
                                          <CloudUpload className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                                          <Input
                                              type="file"
                                              multiple
                                              className="pl-10"
                                              {...rest}
                                              onChange={(e) => onChange(e.target.files)}
                                          />
                                      </div>
                                  </FormControl>
                                  <FormDescription>يمكنك رفع ملفات متعددة.</FormDescription>
                                  <FormMessage />
                              </FormItem>
                          )}
                      />
                  ))}
                </CardContent>
              </Card>

              {/* ملاحظات عامة + أزرار */}
              <Card className="border-dashed">
                <CardHeader><CardTitle>📝 ملاحظات عامة</CardTitle></CardHeader>
                <CardContent>
                  <FormField control={control} name="notes" render={({ field }) => (
                    <FormItem>
                      <FormLabel>ملاحظات إضافية</FormLabel>
                      <FormControl><Textarea placeholder="أضف أي ملاحظات أو تفاصيل إضافية هنا..." className="resize-y" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </CardContent>
              </Card>

              <div className="flex justify-end gap-4">
                <Button type="button" variant="outline" onClick={() => reset()} disabled={isSubmitting}>
                  <RotateCcw className="mr-2 h-4 w-4" />
                  إعادة تعيين
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'جاري الحفظ...' : 'حفظ المهمة'}
                  {!isSubmitting && <Save className="ml-2 h-4 w-4" />}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
