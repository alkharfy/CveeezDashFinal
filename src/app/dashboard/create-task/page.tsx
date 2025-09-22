'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { CloudUpload, Save, RotateCcw } from 'lucide-react';
import { useRouter } from 'next/navigation';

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

const formSchema = z.object({
  clientName: z.string().min(2, { message: 'يجب إدخال اسم العميل.' }),
  phone: z.string().min(10, { message: 'يجب إدخال رقم هاتف صحيح.' }),
  service: z.string().min(1, { message: 'يجب اختيار نوع الخدمة.' }),
  language: z.string().min(1, { message: 'يجب اختيار اللغة.' }),
  deliveryDuration: z.string().min(1, { message: 'يجب اختيار مدة التسليم.' }),
  paymentMethod: z.string().min(1, { message: 'يجب اختيار طريقة الدفع.' }),
  notes: z.string().optional(),
  files: z.custom<FileList>().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export default function CreateTaskPage() {
  const { toast } = useToast();
  const router = useRouter();
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      clientName: '',
      phone: '',
      service: '',
      language: '',
      deliveryDuration: '',
      paymentMethod: '',
      notes: '',
    },
  });

  const [isSubmitting, setIsSubmitting] = React.useState(false);

  async function onSubmit(values: FormValues) {
    setIsSubmitting(true);
    const formData = new FormData();

    Object.entries(values).forEach(([key, value]) => {
      if (key === 'files') {
        if (value) {
          Array.from(value as FileList).forEach((file) => {
            formData.append('files', file);
          });
        }
      } else if (value) {
        formData.append(key, value as string);
      }
    });

    try {
      const res = await fetch('/api/create-task', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "فشل في إنشاء المهمة.");
      }

      toast({
        title: 'نجاح!',
        description: 'تم إنشاء المهمة الجديدة بنجاح.',
      });
      form.reset();
      router.push('/dashboard');

    } catch (err: any) {
      console.error(err);
      toast({
        title: 'خطأ في إنشاء المهمة',
        description: err.message || 'حدث خطأ غير متوقع.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight font-headline">إنشاء مهمة جديدة</h1>
      <Card>
        <CardHeader>
          <CardTitle>تفاصيل المهمة</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <div className="grid md:grid-cols-2 gap-8">
                <FormField
                  control={form.control}
                  name="clientName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>اسم العميل</FormLabel>
                      <FormControl>
                        <Input placeholder="مثال: محمد أحمد" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>رقم الهاتف</FormLabel>
                      <FormControl>
                        <Input placeholder="مثال: 01012345678" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="service"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>نوع الخدمة</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="اختر نوع الخدمة" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {SERVICE_TYPES.map((s) => (
                            <SelectItem key={s} value={s}>{s}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="language"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>اللغة</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="اختر اللغة" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {LANGUAGES.map((l) => (
                            <SelectItem key={l} value={l}>{l}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="deliveryDuration"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>مدة التسليم</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="اختر مدة التسليم" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {DELIVERY_OPTIONS.map((d) => (
                            <SelectItem key={d} value={d}>{d}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="paymentMethod"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>طريقة الدفع</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="اختر طريقة الدفع" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {PAYMENT_METHODS.map((p) => (
                            <SelectItem key={p} value={p}>{p}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="files"
                render={({ field: { onChange, value, ...rest } }) => (
                  <FormItem>
                    <FormLabel>المرفقات</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <CloudUpload className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <Input
                          type="file"
                          multiple
                          className="pl-10"
                          {...rest}
                          onChange={(event) => {
                            onChange(event.target.files);
                          }}
                        />
                      </div>
                    </FormControl>
                    <FormDescription>
                      يمكنك رفع ملفات متعددة مثل السيرة الذاتية القديمة أو الشهادات.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ملاحظات إضافية</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="أضف أي ملاحظات أو تفاصيل إضافية هنا..."
                        className="resize-y"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-4">
                 <Button type="button" variant="outline" onClick={() => form.reset()} disabled={isSubmitting}>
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
