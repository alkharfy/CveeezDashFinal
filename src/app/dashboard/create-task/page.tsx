'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Button,
  TextField,
  Typography,
  Card,
  CardContent,
  MenuItem,
  Select,
  InputLabel,
  FormControl,
  Chip,
  IconButton,
  Switch,
  Snackbar,
  Alert,
  Divider,
  CircularProgress,
  FormControlLabel,
} from '@mui/material';
import {
  PersonOutline,
  PhoneOutlined,
  EmailOutlined,
  Message,
  LocationOnOutlined,
  StarBorder,
  WorkOutline,
  CalendarToday,
  Add,
  DeleteOutline,
  NotesOutlined,
  CalculateOutlined,
  PaymentsOutlined,
  SavingsOutlined,
  UploadFile,
  Close,
  Save,
  Send,
} from '@mui/icons-material';

import {
  auth,
  db,
  storage,
  serverTimestamp,
  Timestamp,
  doc,
  setDoc,
  getDocs,
  query,
  collection,
  where,
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
} from '@/lib/firebase';
import type { TaskServiceItem, ExperienceItem, UserRef } from '@/types';

const CreateTaskPage: React.FC = () => {
  // State
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success',
  });

  // Form state
  const [name, setName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [education, setEducation] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [experienceText, setExperienceText] = useState('');
  const [notes, setNotes] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [paid, setPaid] = useState('0');
  const [total, setTotal] = useState('0');
  const [remaining, setRemaining] = useState('0');
  const [taskDate, setTaskDate] = useState<Date>(new Date());
  const [taskId, setTaskId] = useState('');

  const [designer, setDesigner] = useState<string>('');
  const [moderator, setModerator] = useState<string>('');
  const [waSrc, setWaSrc] = useState<string>('');
  const [payMethod, setPayMethod] = useState<string>('');

  const [serviceItems, setServiceItems] = useState<TaskServiceItem[]>([]);
  const [skills, setSkills] = useState<string[]>([]);
  const [exps, setExps] = useState<ExperienceItem[]>([]);

  const [oldCv, setOldCv] = useState<string[]>([]);
  const [certs, setCerts] = useState<string[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [pay1, setPay1] = useState<string[]>([]);
  const [pay2, setPay2] = useState<string[]>([]);

  const [designers, setDesigners] = useState<UserRef[]>([]);
  const [moderators, setModerators] = useState<UserRef[]>([]);

  // Options
  const services = [
    'سيرة ذاتية (ATS)',
    'سيرة ذاتية (Standard)',
    'تحسين بروفايل لينكدإن',
    'سيرة ذاتية بنمط Europass',
    'بورتفوليو أعمال',
    'التقديم على 1000 وظيفة',
    'تعديل/تحسين السيرة',
    'سيرة ذاتية بنمط الخليج',
  ];
  const langs = [
    'عربي',
    'إنجليزي',
    'ثنائي (ع+E)',
    'فرنسي',
    'ألماني',
    'صيني',
    'ياباني',
    'روسي',
    'برتغالي',
  ];
  const dels = ['3 ساعات', '6 ساعات', '12 ساعة', '24 ساعة', '48 ساعة', '72 ساعة'];
  const waSources = ['1065236963', '1550363738', '1507178299', '1001482501'];
  const payMethods = [
    'instapay',
    'فودفون كاش 1065236963',
    'فودفون كاش 01029010778',
    'Payment request paysky',
    'لينك دفع كاشير',
    'تحويله بنكيه',
  ];
  const months = Array.from({ length: 12 }, (_, i) => (i + 1).toString().padStart(2, '0'));
  const years = Array.from({ length: 111 }, (_, i) => (1990 + i).toString());

  // Helpers
  const norm = (s: string): string => {
    const ar = '٠١٢٣٤٥٦٧٨٩';
    const en = '0123456789';
    let result = s.replace(/٬/g, '').replace(/٫/g, '.');
    for (let i = 0; i < ar.length; i++) {
      result = result.replace(new RegExp(ar[i], 'g'), en[i]);
    }
    return result;
  };

  const num = (s: string): number => parseFloat(norm(s).replace(/,/g, '.')) || 0;

  const validateEmail = (v: string): string | null => {
    if (!v.trim()) return null;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? null : 'صيغة بريد غير صحيحة';
  };

  const validatePhone = (v: string): string | null => {
    const s = norm(v.trim()).replace(/\D/g, '');
    return s.length < 10 ? 'رقم غير مكتمل' : null;
  };

  // Auto-calculate remaining
  useEffect(() => {
    const calc = () => {
      setRemaining((num(total) - num(paid)).toFixed(2));
    };
    calc();
  }, [total, paid]);

  // Generate new task ID
  const newId = useCallback(() => {
    const newDocRef = doc(collection(db, 'tasks'));
    setTaskId(newDocRef.id);
  }, []);

  // Load users and generate ID on initial mount
  useEffect(() => {
    newId();
    const loadUsers = async () => {
      try {
        const dsSnapshot = await getDocs(query(collection(db, 'users'), where('role', '==', 'designer')));
        const msSnapshot = await getDocs(query(collection(db, 'users'), where('role', '==', 'moderator')));

        setDesigners(
          dsSnapshot.docs.map((d) => ({
            uid: d.id,
            name: d.data().displayName || d.data().email || 'Designer',
          }))
        );
        setModerators(
          msSnapshot.docs.map((d) => ({
            uid: d.id,
            name: d.data().displayName || d.data().email || 'Moderator',
          }))
        );
      } catch (e: any) {
        setSnackbar({ open: true, message: `تعذّر تحميل المستخدمين: ${e.message}`, severity: 'error' });
      } finally {
        setLoading(false);
      }
    };
    loadUsers();
  }, [newId]);

  // Reset form
  const reset = useCallback(() => {
    setName('');
    setJobTitle('');
    setPhone('');
    setAddress('');
    setEducation('');
    setSkillsText('');
    setExperienceText('');
    setNotes('');
    setEmail('');
    setWhatsapp('');
    setTotal('0');
    setPaid('0');
    setRemaining('0');
    setDesigner('');
    setModerator('');
    setWaSrc('');
    setPayMethod('');
    setServiceItems([]);
    setSkills([]);
    setExps([]);
    setOldCv([]);
    setCerts([]);
    setImages([]);
    setPay1([]);
    setPay2([]);
    setTaskDate(new Date());
    newId();
  }, [newId]);

  // Submit
  const submit = async () => {
    if (!designer || !moderator) {
      setSnackbar({ open: true, message: 'اختَر المصمم والمودريتور', severity: 'error' });
      return;
    }
    if (serviceItems.length === 0) {
      setSnackbar({ open: true, message: 'أضف خدمة واحدة على الأقل', severity: 'error' });
      return;
    }

    setSubmitting(true);
    try {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error('User not authenticated');
      if (!taskId) throw new Error('Task ID is not set');

      const data = {
        taskId,
        createdBy: uid,
        createdAt: serverTimestamp(),
        taskDate: Timestamp.fromDate(taskDate),
        client: {
          name: name.trim(),
          jobTitle: jobTitle.trim(),
          phone: phone.trim(),
          address: address.trim(),
          education: education.trim(),
          skills: skillsText.trim(),
          skillsList: skills,
          experience: experienceText.trim(),
          experienceList: exps.map((e) => ({
            ...e,
            endMonth: e.isCurrent ? null : e.endMonth,
            endYear: e.isCurrent ? null : e.endYear,
          })),
          email: email.trim(),
          emailLower: email.trim().toLowerCase(),
          whatsapp: whatsapp.trim(),
        },
        services: serviceItems.map((e) => ({ ...e })),
        assignees: { designerId: designer, moderatorId: moderator },
        notes,
        supervisorNotes: '',
        managerNotes: '',
        finance: {
          total: num(total),
          paid: num(paid),
          remaining: num(remaining),
          currency: 'EGP',
          whatsappSource: waSrc,
          paymentMethod: payMethod,
        },
        uploads: {
          oldCv,
          certificates: certs,
          images,
          payment1: pay1,
          payment2: pay2,
        },
        status: 'new',
      };

      await setDoc(doc(db, 'tasks', taskId), data);
      setSnackbar({ open: true, message: 'تم حفظ البيانات بنجاح ✅', severity: 'success' });
      reset();
    } catch (e: any) {
      setSnackbar({ open: true, message: `حصل خطأ: ${e.message}`, severity: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height="100vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box
        sx={{
          background: 'linear-gradient(90deg, #4F46E5, #06B6D4)',
          padding: '16px',
          color: 'white',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Typography variant="h6" fontWeight="bold">
          تسجيل مهمة / عميل
        </Typography>
        <Button
          variant="contained"
          startIcon={<Save />}
          onClick={submit}
          disabled={submitting}
        >
          {submitting ? 'جارٍ الحفظ...' : 'حفظ'}
        </Button>
      </Box>

      <Box p={3}>
        {/* بيانات العميل */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" fontWeight="bold" gutterBottom>
              بيانات العميل
            </Typography>

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2, mb: 2 }}>
              <Box>
                <TextField
                  label="الاسم"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  fullWidth
                  InputProps={{ startAdornment: <PersonOutline /> }}
                />
              </Box>
              <Box>
                <FormControl fullWidth>
                  <InputLabel>مصدر واتساب</InputLabel>
                  <Select value={waSrc} onChange={(e) => setWaSrc(e.target.value as string)}>
                    {waSources.map((src) => (
                      <MenuItem key={src} value={src}>
                        {src}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>
            </Box>

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2, mb: 2 }}>
              <Box>
                <TextField
                  label="المسمى الوظيفي"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  fullWidth
                  InputProps={{ startAdornment: <WorkOutline /> }}
                />
              </Box>
              <Box>
                <TextField
                  label="رقم التليفون"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  fullWidth
                  type="tel"
                  InputProps={{ startAdornment: <PhoneOutlined /> }}
                  error={!!validatePhone(phone)}
                  helperText={validatePhone(phone)}
                />
              </Box>
            </Box>

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2, mb: 2 }}>
              <Box>
                <TextField
                  label="البريد الإلكتروني"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  fullWidth
                  type="email"
                  InputProps={{ startAdornment: <EmailOutlined /> }}
                  error={!!validateEmail(email)}
                  helperText={validateEmail(email)}
                />
              </Box>
              <Box>
                <TextField
                  label="رقم الواتساب"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  fullWidth
                  type="tel"
                  InputProps={{ startAdornment: <Message /> }}
                />
              </Box>
            </Box>

            <Box sx={{ mb: 2 }}>
              <TextField
                label="العنوان"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                fullWidth
                InputProps={{ startAdornment: <LocationOnOutlined /> }}
              />
            </Box>

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '3fr 1fr' }, gap: 2, mb: 2 }}>
              <Box>
                <TextField
                  label="المهارات (نص حر)"
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  fullWidth
                  InputProps={{ startAdornment: <StarBorder /> }}
                />
              </Box>
              <Box>
                <Button
                  variant="outlined"
                  startIcon={<Add />}
                  onClick={() => {
                    const skill = prompt('أدخل مهارة');
                    if (skill && skill.trim()) {
                      setSkills((prev) => [...prev, skill.trim()]);
                    }
                  }}
                  fullWidth
                >
                  إضافة مهارة
                </Button>
              </Box>
            </Box>

            {skills.length > 0 && (
              <Box sx={{ mb: 2 }}>
                <Box>
                  {skills.map((skill, i) => (
                    <Chip
                      key={i}
                      label={skill}
                      onDelete={() => setSkills((prev) => prev.filter((_, idx) => idx !== i))}
                      sx={{ m: 0.5 }}
                    />
                  ))}
                </Box>
              </Box>
            )}

            <Box sx={{ mb: 2 }}>
              <TextField
                label="الخبرات (نص حر)"
                value={experienceText}
                onChange={(e) => setExperienceText(e.target.value)}
                multiline
                rows={3}
                fullWidth
                InputProps={{ startAdornment: <WorkOutline /> }}
              />
            </Box>

            <Box sx={{ mb: 2 }}>
              <Box display="flex" alignItems="center">
                <Typography variant="subtitle1" fontWeight="bold">
                  خبرات تفصيلية
                </Typography>
                <IconButton
                  onClick={() => {
                    const now = new Date();
                    setExps((prev) => [
                      ...prev,
                      {
                        companyName: '',
                        jobTitle: '',
                        startMonth: months[now.getMonth()],
                        startYear: now.getFullYear().toString(),
                        endMonth: months[now.getMonth()],
                        endYear: now.getFullYear().toString(),
                        isCurrent: false,
                        notes: '',
                      },
                    ]);
                  }}
                >
                  <Add />
                </IconButton>
              </Box>
            </Box>

            {exps.map((exp, i) => (
              <Card key={i} variant="outlined" sx={{ p: 2, mb: 2 }}>
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2, mb: 2 }}>
                  <Box>
                    <TextField
                      label="اسم الشركة"
                      value={exp.companyName}
                      onChange={(e) => {
                        const newExps = [...exps];
                        newExps[i].companyName = e.target.value;
                        setExps(newExps);
                      }}
                      fullWidth
                    />
                  </Box>
                  <Box>
                    <TextField
                      label="المسمى الوظيفي بالشركة"
                      value={exp.jobTitle}
                      onChange={(e) => {
                        const newExps = [...exps];
                        newExps[i].jobTitle = e.target.value;
                        setExps(newExps);
                      }}
                      fullWidth
                    />
                  </Box>
                </Box>

                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr 1fr' }, gap: 2, mb: 2 }}>
                  <Box>
                    <FormControl fullWidth>
                      <InputLabel>بداية (شهر)</InputLabel>
                      <Select
                        value={exp.startMonth}
                        onChange={(e) => {
                          const newExps = [...exps];
                          newExps[i].startMonth = e.target.value as string;
                          setExps(newExps);
                        }}
                      >
                        {months.map((m) => (
                          <MenuItem key={m} value={m}>
                            {m}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Box>
                  <Box>
                    <FormControl fullWidth>
                      <InputLabel>بداية (سنة)</InputLabel>
                      <Select
                        value={exp.startYear}
                        onChange={(e) => {
                          const newExps = [...exps];
                          newExps[i].startYear = e.target.value as string;
                          setExps(newExps);
                        }}
                      >
                        {years.map((y) => (
                          <MenuItem key={y} value={y}>
                            {y}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Box>
                  <Box>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={exp.isCurrent}
                          onChange={(e) => {
                            const newExps = [...exps];
                            newExps[i].isCurrent = e.target.checked;
                            setExps(newExps);
                          }}
                        />
                      }
                      label="حاليًا"
                    />
                  </Box>
                </Box>

                {!exp.isCurrent && (
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2, mb: 2 }}>
                    <Box>
                      <FormControl fullWidth>
                        <InputLabel>نهاية (شهر)</InputLabel>
                        <Select
                          value={exp.endMonth || ''}
                          onChange={(e) => {
                            const newExps = [...exps];
                            newExps[i].endMonth = e.target.value as string;
                            setExps(newExps);
                          }}
                        >
                          {months.map((m) => (
                            <MenuItem key={m} value={m}>
                              {m}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Box>
                    <Box>
                      <FormControl fullWidth>
                        <InputLabel>نهاية (سنة)</InputLabel>
                        <Select
                          value={exp.endYear || ''}
                          onChange={(e) => {
                            const newExps = [...exps];
                            newExps[i].endYear = e.target.value as string;
                            setExps(newExps);
                          }}
                        >
                          {years.map((y) => (
                            <MenuItem key={y} value={y}>
                              {y}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Box>
                  </Box>
                )}

                <Box sx={{ mb: 2 }}>
                  <TextField
                    label="ملاحظات"
                    value={exp.notes}
                    onChange={(e) => {
                      const newExps = [...exps];
                      newExps[i].notes = e.target.value;
                      setExps(newExps);
                    }}
                    multiline
                    rows={2}
                    fullWidth
                  />
                </Box>

                <Box>
                  <IconButton
                    onClick={() => setExps((prev) => prev.filter((_, idx) => idx !== i))}
                    color="error"
                  >
                    <DeleteOutline />
                  </IconButton>
                </Box>
              </Card>
            ))}

            <Box>
              <TextField
                label="تاريخ المهمة"
                value={`${taskDate.getDate().toString().padStart(2, '0')}/${(taskDate.getMonth() + 1)
                  .toString()
                  .padStart(2, '0')}/${taskDate.getFullYear()}`}
                fullWidth
                InputProps={{ endAdornment: <CalendarToday /> }}
                onClick={() => {
                  // You'd use a DatePicker modal here
                }}
              />
              <input
                type="date"
                value={taskDate.toISOString().split('T')[0]}
                onChange={(e) => setTaskDate(new Date(e.target.value))}
                style={{ display: 'none' }}
                id="taskDateInput"
              />
              <label htmlFor="taskDateInput">
                <Button variant="outlined" fullWidth>
                  اختر التاريخ
                </Button>
              </label>
            </Box>
          </CardContent>
        </Card>

        {/* الخدمات */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" fontWeight="bold" gutterBottom>
              الخدمات
            </Typography>

            {serviceItems.map((item, i) => (
              <Card key={i} variant="outlined" sx={{ p: 2, mb: 2 }}>
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr 1fr' }, gap: 2, mb: 2, alignItems: 'center' }}>
                  <Box>
                    <FormControl fullWidth>
                      <InputLabel>الخدمة</InputLabel>
                      <Select
                        value={item.type}
                        onChange={(e) => {
                          const newItems = [...serviceItems];
                          newItems[i].type = e.target.value as string;
                          setServiceItems(newItems);
                        }}
                      >
                        {services.map((s) => (
                          <MenuItem key={s} value={s}>
                            {s}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Box>
                  <Box>
                    <FormControl fullWidth>
                      <InputLabel>اللغة</InputLabel>
                      <Select
                        value={item.language}
                        onChange={(e) => {
                          const newItems = [...serviceItems];
                          newItems[i].language = e.target.value as string;
                          setServiceItems(newItems);
                        }}
                      >
                        {langs.map((l) => (
                          <MenuItem key={l} value={l}>
                            {l}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Box>
                  <Box>
                    <FormControl fullWidth>
                      <InputLabel>وقت التسليم</InputLabel>
                      <Select
                        value={item.deliveryTime}
                        onChange={(e) => {
                          const newItems = [...serviceItems];
                          newItems[i].deliveryTime = e.target.value as string;
                          setServiceItems(newItems);
                        }}
                      >
                        {dels.map((d) => (
                          <MenuItem key={d} value={d}>
                            {d}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Box>
                </Box>

                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2 }}>
                  <IconButton
                    onClick={() => setServiceItems((prev) => prev.filter((_, idx) => idx !== i))}
                    color="error"
                  >
                    <DeleteOutline />
                  </IconButton>
                </Box>

                <Box>
                  <TextField
                    label="ملاحظات (اختياري)"
                    value={item.notes}
                    onChange={(e) => {
                      const newItems = [...serviceItems];
                      newItems[i].notes = e.target.value;
                      setServiceItems(newItems);
                    }}
                    fullWidth
                  />
                </Box>
              </Card>
            ))}

            <Button
              variant="outlined"
              startIcon={<Add />}
              onClick={() =>
                setServiceItems([
                  ...serviceItems,
                  { type: services[0], language: langs[0], deliveryTime: dels[0], notes: '' },
                ])
              }
            >
              إضافة خدمة
            </Button>
          </CardContent>
        </Card>

        {/* التعيين */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" fontWeight="bold" gutterBottom>
              التعيين
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
              <Box>
                <FormControl fullWidth>
                  <InputLabel>المصمم</InputLabel>
                  <Select value={designer} onChange={(e) => setDesigner(e.target.value as string)}>
                    {designers.map((d) => (
                      <MenuItem key={d.uid} value={d.uid}>
                        {d.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>
              <Box>
                <FormControl fullWidth>
                  <InputLabel>المودريتور</InputLabel>
                  <Select value={moderator} onChange={(e) => setModerator(e.target.value as string)}>
                    {moderators.map((m) => (
                      <MenuItem key={m.uid} value={m.uid}>
                        {m.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>
            </Box>
          </CardContent>
        </Card>

        {/* الجزء المالي */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" fontWeight="bold" gutterBottom>
              الجزء المالي
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2, mb: 2 }}>
              <Box>
                <TextField
                  label="الإجمالي"
                  value={total}
                  onChange={(e) => setTotal(e.target.value)}
                  required
                  fullWidth
                  type="number"
                  InputProps={{ startAdornment: <CalculateOutlined /> }}
                />
              </Box>
              <Box>
                <TextField
                  label="المدفوع"
                  value={paid}
                  onChange={(e) => setPaid(e.target.value)}
                  required
                  fullWidth
                  type="number"
                  InputProps={{ startAdornment: <PaymentsOutlined /> }}
                />
              </Box>
            </Box>

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2, mb: 2 }}>
              <Box>
                <TextField
                  label="المتبقي"
                  value={remaining}
                  disabled
                  fullWidth
                  type="number"
                  InputProps={{ startAdornment: <SavingsOutlined /> }}
                />
              </Box>
              <Box>
                <FormControl fullWidth>
                  <InputLabel>طريقة الدفع</InputLabel>
                  <Select value={payMethod} onChange={(e) => setPayMethod(e.target.value as string)}>
                    {payMethods.map((m) => (
                      <MenuItem key={m} value={m}>
                        {m}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>
            </Box>

            <Box>
              <TextField label="العملة" value="EGP" disabled fullWidth />
            </Box>
          </CardContent>
        </Card>

        {/* مرفقات العميل */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" fontWeight="bold" gutterBottom>
              مرفقات العميل
            </Typography>

            <Box mb={2}>
              <Typography fontWeight="bold">CV قديم</Typography>
              <Box mt={1}>
                <Button variant="outlined" startIcon={<UploadFile />} component="label">
                  رفع
                  <input
                    type="file"
                    hidden
                    multiple
                    onChange={async (e) => {
                      const files = e.target.files;
                      if (!files) return;
                      if (!taskId) {
                        setSnackbar({ open: true, message: 'Task ID not available for upload.', severity: 'error' });
                        return;
                      }
                      const urls: string[] = [];
                      for (let i = 0; i < files.length; i++) {
                        const file = files[i];
                        const fileName = `${Date.now()}_${file.name.replace(/ /g, '_')}`;
                        const storageReference = storageRef(storage, `tasks/${taskId}/old_cv/${fileName}`);
                        await uploadBytes(storageReference, file);
                        const url = await getDownloadURL(storageReference);
                        urls.push(url);
                      }
                      setOldCv((prev) => [...prev, ...urls]);
                    }}
                  />
                </Button>
                <Box mt={1}>
                  {oldCv.map((url, i) => (
                    <Chip
                      key={i}
                      label={decodeURIComponent(url.split('/').pop()?.split('?')[0].split('_').slice(1).join('_') || 'ملف')}
                      onDelete={() => setOldCv((prev) => prev.filter((_, idx) => idx !== i))}
                      sx={{ m: 0.5 }}
                    />
                  ))}
                </Box>
              </Box>
            </Box>

            <Divider sx={{ my: 2 }} />

            <Box mb={2}>
              <Typography fontWeight="bold">شهادات</Typography>
              <Box mt={1}>
                <Button variant="outlined" startIcon={<UploadFile />} component="label">
                  رفع
                  <input
                    type="file"
                    hidden
                    multiple
                    onChange={async (e) => {
                      const files = e.target.files;
                      if (!files) return;
                      if (!taskId) {
                        setSnackbar({ open: true, message: 'Task ID not available for upload.', severity: 'error' });
                        return;
                      }
                      const urls: string[] = [];
                      for (let i = 0; i < files.length; i++) {
                        const file = files[i];
                        const fileName = `${Date.now()}_${file.name.replace(/ /g, '_')}`;
                        const storageReference = storageRef(storage, `tasks/${taskId}/certificates/${fileName}`);
                        await uploadBytes(storageReference, file);
                        const url = await getDownloadURL(storageReference);
                        urls.push(url);
                      }
                      setCerts((prev) => [...prev, ...urls]);
                    }}
                  />
                </Button>
                <Box mt={1}>
                  {certs.map((url, i) => (
                    <Chip
                      key={i}
                      label={decodeURIComponent(url.split('/').pop()?.split('?')[0].split('_').slice(1).join('_') || 'ملف')}
                      onDelete={() => setCerts((prev) => prev.filter((_, idx) => idx !== i))}
                      sx={{ m: 0.5 }}
                    />
                  ))}
                </Box>
              </Box>
            </Box>

            <Divider sx={{ my: 2 }} />

            <Box mb={2}>
              <Typography fontWeight="bold">صور</Typography>
              <Box mt={1}>
                <Button variant="outlined" startIcon={<UploadFile />} component="label">
                  رفع
                  <input
                    type="file"
                    hidden
                    multiple
                    accept="image/*"
                    onChange={async (e) => {
                      const files = e.target.files;
                      if (!files) return;
                       if (!taskId) {
                        setSnackbar({ open: true, message: 'Task ID not available for upload.', severity: 'error' });
                        return;
                      }
                      const urls: string[] = [];
                      for (let i = 0; i < files.length; i++) {
                        const file = files[i];
                        const fileName = `${Date.now()}_${file.name.replace(/ /g, '_')}`;
                        const storageReference = storageRef(storage, `tasks/${taskId}/images/${fileName}`);
                        await uploadBytes(storageReference, file);
                        const url = await getDownloadURL(storageReference);
                        urls.push(url);
                      }
                      setImages((prev) => [...prev, ...urls]);
                    }}
                  />
                </Button>
                <Box mt={1}>
                  {images.map((url, i) => (
                    <Box
                      key={i}
                      sx={{
                        display: 'inline-block',
                        position: 'relative',
                        width: 76,
                        height: 76,
                        borderRadius: '10px',
                        border: '1px solid #ccc',
                        overflow: 'hidden',
                        mx: 0.5,
                        my: 0.5,
                      }}
                    >
                      <img
                        src={url}
                        alt="preview"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      <IconButton
                        size="small"
                        sx={{
                          position: 'absolute',
                          top: 0,
                          right: 0,
                          backgroundColor: 'rgba(0,0,0,0.5)',
                          color: 'white',
                          '&:hover': { backgroundColor: 'rgba(0,0,0,0.7)' },
                        }}
                        onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                      >
                        <Close fontSize="small" />
                      </IconButton>
                    </Box>
                  ))}
                </Box>
              </Box>
            </Box>

            <Divider sx={{ my: 2 }} />

            <Box mb={2}>
              <Typography fontWeight="bold">دفع أول</Typography>
              <Box mt={1}>
                <Button variant="outlined" startIcon={<UploadFile />} component="label">
                  رفع
                  <input
                    type="file"
                    hidden
                    multiple
                    onChange={async (e) => {
                      const files = e.target.files;
                      if (!files) return;
                       if (!taskId) {
                        setSnackbar({ open: true, message: 'Task ID not available for upload.', severity: 'error' });
                        return;
                      }
                      const urls: string[] = [];
                      for (let i = 0; i < files.length; i++) {
                        const file = files[i];
                        const fileName = `${Date.now()}_${file.name.replace(/ /g, '_')}`;
                        const storageReference = storageRef(storage, `tasks/${taskId}/payment_1/${fileName}`);
                        await uploadBytes(storageReference, file);
                        const url = await getDownloadURL(storageReference);
                        urls.push(url);
                      }
                      setPay1((prev) => [...prev, ...urls]);
                    }}
                  />
                </Button>
                <Box mt={1}>
                  {pay1.map((url, i) => (
                    <Chip
                      key={i}
                      label={decodeURIComponent(url.split('/').pop()?.split('?')[0].split('_').slice(1).join('_') || 'ملف')}
                      onDelete={() => setPay1((prev) => prev.filter((_, idx) => idx !== i))}
                      sx={{ m: 0.5 }}
                    />
                  ))}
                </Box>
              </Box>
            </Box>

            <Divider sx={{ my: 2 }} />

            <Box mb={2}>
              <Typography fontWeight="bold">دفع ثاني</Typography>
              <Box mt={1}>
                <Button variant="outlined" startIcon={<UploadFile />} component="label">
                  رفع
                  <input
                    type="file"
                    hidden
                    multiple
                    onChange={async (e) => {
                      const files = e.target.files;
                      if (!files) return;
                       if (!taskId) {
                        setSnackbar({ open: true, message: 'Task ID not available for upload.', severity: 'error' });
                        return;
                      }
                      const urls: string[] = [];
                      for (let i = 0; i < files.length; i++) {
                        const file = files[i];
                        const fileName = `${Date.now()}_${file.name.replace(/ /g, '_')}`;
                        const storageReference = storageRef(storage, `tasks/${taskId}/payment_2/${fileName}`);
                        await uploadBytes(storageReference, file);
                        const url = await getDownloadURL(storageReference);
                        urls.push(url);
                      }
                      setPay2((prev) => [...prev, ...urls]);
                    }}
                  />
                </Button>
                <Box mt={1}>
                  {pay2.map((url, i) => (
                    <Chip
                      key={i}
                      label={decodeURIComponent(url.split('/').pop()?.split('?')[0].split('_').slice(1).join('_') || 'ملف')}
                      onDelete={() => setPay2((prev) => prev.filter((_, idx) => idx !== i))}
                      sx={{ m: 0.5 }}
                    />
                  ))}
                </Box>
              </Box>
            </Box>
          </CardContent>
        </Card>

        {/* ملاحظات عامة */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" fontWeight="bold" gutterBottom>
              ملاحظات عامة
            </Typography>
            <TextField
              label="ملاحظات"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              multiline
              minRows={3}
              fullWidth
              InputProps={{ startAdornment: <NotesOutlined /> }}
            />
          </CardContent>
        </Card>

        <Button
          variant="contained"
          startIcon={submitting ? <CircularProgress size={18} /> : <Send />}
          onClick={submit}
          disabled={submitting}
          fullWidth
        >
          {submitting ? 'جارٍ الحفظ...' : 'إرسال وحفظ'}
        </Button>
      </Box>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
      >
        <Alert
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default CreateTaskPage;
