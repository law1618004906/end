import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

async function seed() {
  const leaderName = 'علي زاير جاسم الحميداوي';

  let leader = await db.leaders.findFirst({ where: { full_name: leaderName } });
  if (!leader) {
    leader = await db.leaders.create({ data: { full_name: leaderName } });
    console.log(`Created leader: ${leaderName} (id=${leader.id})`);
  } else {
    console.log(`Found existing leader: ${leaderName} (id=${leader.id})`);
  }

  const personsData = [
    { full_name: 'محمد حامد سعد', phone: '79424882770', residence: 'م الصدر', workplace: 'موظف', center_info: 'مدرسه البشير 501902', station_number: '5', votes_count: 0 },
    { full_name: 'حيدر ناصر كربدي', phone: '52061491730', residence: 'م الصدر', workplace: 'كاسب', center_info: 'مدرسه قاسم المبرقع012901', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'احمد محمد دعيج', phone: '48608260770', residence: 'م الصدر', workplace: 'موظف', center_info: 'مدرسه الرباب 201902', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'مرتضى كريم حسن', phone: null, residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'سجاد رمضان كاظم', phone: '29168531770', residence: 'م الصدر', workplace: 'كاسب', center_info: 'مدرسه الصفون 402901', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'زهراء فاضل عبد الساده', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: '=', station_number: null, votes_count: 0 },
    { full_name: 'منتظر فاضل عبد الساده', phone: '=', residence: 'م الصدر', workplace: 'موظف', center_info: '=', station_number: null, votes_count: 0 },
    { full_name: 'علي فاضل عبد الساده', phone: '=', residence: 'م الصدر', workplace: 'موظف', center_info: '=', station_number: '6', votes_count: 0 },
    { full_name: 'نوال جبر محي', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: '=', station_number: '7', votes_count: 0 },
    { full_name: 'فاضل عبد الساده كاظم', phone: '18886731770', residence: 'م الصدر', workplace: 'متقاعد', center_info: 'ثانويه الرباب 101902', station_number: null, votes_count: 0 },
    { full_name: 'مؤيد جيان عبد الساده', phone: '=', residence: 'م الصدر', workplace: 'كاسب', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'عبد الساده كاظم', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'محمد مؤيد جيان عبد الساده', phone: '=', residence: 'م الصدر', workplace: 'كاسب', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'حسين مؤيد جيان عبد الساده', phone: '62168770770', residence: 'م الصدر', workplace: 'كاسب', center_info: 'مدرسه عز الدين 401211', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'زينب عبد الواحد عرمش', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: 'مدرسه البشير 501902', station_number: '3', votes_count: 0 },
    { full_name: 'هديل علي محمد', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: 'مدرسه كميل بن زياد 301211', station_number: '6', votes_count: 0 },
    { full_name: 'دعاء قاسم حسين', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'حيدر علي حميد', phone: '=', residence: 'م الصدر', workplace: 'كاسب', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'سجاد علي حميد', phone: '=', residence: 'م الصدر', workplace: 'كاسب', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'علي حميد مفامس', phone: '74544861770', residence: 'م الصدر', workplace: 'موظف', center_info: 'مدرسه البشير 501902', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'مصطفى كاظم زامل', phone: '09741921770', residence: 'مدينه الصدر', workplace: 'موظف', center_info: 'مدرسه النسيم 401902', station_number: '5', votes_count: 0 },
    { full_name: 'زينب حاتم محمد', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'باقر علي عبد الحسن', phone: '00971661770', residence: 'م الصدر', workplace: 'موظف', center_info: 'مدرسه درب الشهاده 100901', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'اسراء حنون موسى', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: '=', station_number: null, votes_count: 0 },
    { full_name: 'اياد حسن علاوي', phone: '04418960770', residence: 'م الصدر', workplace: 'موظف الامانه', center_info: 'مدرسه الرباب 201902', station_number: null, votes_count: 0 },
    { full_name: 'هديل حسين جاسم', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: 'مدرسه البشير 501902', station_number: null, votes_count: 0 },
    { full_name: 'علي جواد عبد الكاظم', phone: '=', residence: 'م الصدر', workplace: 'منتسب', center_info: '=', station_number: '6', votes_count: 0 },
    { full_name: 'ذو الفقار جواد عبد الكاظم', phone: '=', residence: 'م الصدر', workplace: 'كاسب', center_info: '=', station_number: '2', votes_count: 0 },
    { full_name: 'محمد الباقر جواد عبد الكاظم', phone: '54460571770', residence: 'م الصدر', workplace: 'موظف', center_info: 'مدرسه الابتعاج 501211', station_number: '2', votes_count: 0 },
    { full_name: 'سهامه حسنان اهجير', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'نور حاتم عبد النبي', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'سليمه فاخر كاظم', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'حسن حاتم عبد النبي', phone: '=', residence: 'م الصدر', workplace: 'كاسب', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'حاتم عبد النبي عنيد', phone: '3574870770', residence: 'م الصدر', workplace: 'موظف', center_info: 'مدرسه الشموس 301902', station_number: '4', votes_count: 0 },
    { full_name: 'علي حاتم عبد النبي', phone: '=', residence: 'بغداد حي اور', workplace: 'كاسب', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'محمد عقيل كصيد', phone: '=', residence: 'حي طارق', workplace: 'كاسب', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'مسلم عقيل محمد', phone: '=', residence: 'بغداد حي اور', workplace: 'كاسب', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'رجاء مطرود فرج', phone: '=', residence: 'حي طارق', workplace: 'ربه بيت', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'ساهر حسين طاهر', phone: '=', residence: 'بغداد حي اور', workplace: 'ربه بيت', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'فاطمه حمادي علي', phone: '=', residence: 'حي طارق', workplace: 'ربه بيت', center_info: '=', station_number: '6', votes_count: 0 },
    { full_name: 'فوزيه عبد كاطع', phone: '=', residence: 'حي طارق', workplace: 'ربة بيت', center_info: '=', station_number: '6', votes_count: 0 },
    { full_name: 'محمد كصيد طويرش', phone: '=', residence: 'حي طارق', workplace: 'متقاعد', center_info: '=', station_number: '7', votes_count: 0 },
    { full_name: 'مالك محمد عميد', phone: '68718501770', residence: 'حي طارق', workplace: 'موظف كهرباء', center_info: 'مدرسه علي الاكبر 800904', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'مالك محمد عميد', phone: '68718501770', residence: 'حي طارق', workplace: 'موظف كهرباء', center_info: 'مدرسه علي الاكبر 800904', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'سيف حميد صبيح', phone: '=', residence: 'م الصدر', workplace: 'موظف', center_info: '=', station_number: '3', votes_count: 0 },
    { full_name: 'مصطفى حيدر صبيح', phone: '94536541730', residence: 'م الصدر', workplace: 'كاسب', center_info: 'مدرسه عز الدين سليم 401211', station_number: '5', votes_count: 0 },
    { full_name: 'محمد هاشم باني', phone: '=', residence: 'م الصدر', workplace: 'موظف', center_info: '=', station_number: '7', votes_count: 0 },
    { full_name: 'حسن حازم باني', phone: '=', residence: 'م الصدر', workplace: 'كاسب', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'غدير حازم باني', phone: '=', residence: 'م الصدر', workplace: 'موظف نفط', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'زينه مزهر عبد الله', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'اديان حازم باني', phone: '=', residence: 'م الصدر', workplace: 'طالب', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'حسين حازم باني', phone: '=', residence: 'م الصدر', workplace: 'طالب', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'حازم باني حسين', phone: '=', residence: 'م الصدر', workplace: 'متقاعد', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'نور جاسم باني', phone: '=', residence: 'م الصدر', workplace: 'طالبه', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'هناء لايج مفتن', phone: '=', residence: null, workplace: 'طالب', center_info: '=', station_number: '7', votes_count: 0 },
    { full_name: 'جاسم باني حسين', phone: '33879931770', residence: 'موظف النفط', workplace: null, center_info: 'مدرسه الخليج العربي 03901', station_number: '2', votes_count: 0 },
    { full_name: 'اسيا جمعه فتين', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: '=', station_number: '2', votes_count: 0 },
    { full_name: 'رقيه حسان مهدي', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'اسماء راضي كناص', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'حسان مهدي كناص', phone: '=', residence: 'م الصدر', workplace: 'موظف', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'عبد الله حسان مهدي', phone: '72384371770', residence: 'م الصدر', workplace: 'موظف تربيه', center_info: 'مدرسه التراث العراقي 601211', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'فريال عبد الرزاق جاسم', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: 'مدرسه ازهر الدليمي 100211', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'نضال عبد الحسن غريب', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'عبد الرزاق جاسم جوني', phone: '=', residence: 'م الصدر', workplace: 'متقاعد', center_info: 'مدرسه فاضل العثماني 700211', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'قاسم عبد الرزاق جاسم', phone: '=', residence: 'م الصدر', workplace: 'متقاعد', center_info: 'مدرسه فاضل العثماني 700211', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'فردوس خلف جلوب', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'مصطفى هاني جوني', phone: '=', residence: 'م الصدر', workplace: 'كاسب', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'هاني جاسم جوني', phone: '=', residence: 'م الصدر', workplace: 'تقاعد', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'مرتضى هاني جاسم جوني', phone: '80211360770', residence: 'م الصدر', workplace: 'موظف تربيه', center_info: 'مدرسه البشير 601902', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'محمد فاضل عبد علي', phone: '4%720400770', residence: 'م الصدر', workplace: 'منتسب', center_info: 'مدرسه محمد الطيب 801211', station_number: null, votes_count: 0 },
    { full_name: 'مرتضى بشير حسين', phone: '45411450770', residence: 'م الصدر', workplace: 'موظف تربيه', center_info: 'مدرستكم الى بن زياد 301211', station_number: null, votes_count: 0 },
    { full_name: 'محمد عباس حميدي', phone: '=', residence: 'م الصدر', workplace: 'كاسب', center_info: '=', station_number: '8', votes_count: 0 },
    { full_name: 'حسين عباس حميدي', phone: '=', residence: 'م الصدر', workplace: 'كاسب', center_info: '=', station_number: '01', votes_count: 0 },
    { full_name: 'علي عباس حميدي', phone: '=', residence: 'م الصدر', workplace: 'كاسب', center_info: 'مدرسه الاهله 307901', station_number: '6', votes_count: 0 },
    { full_name: 'منتظر فليح عبد الله', phone: '=', residence: 'م الصدر', workplace: 'كاسب', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'نسيمه حمدي شكيب', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: 'مدرسه رفح 507401', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'ليح عبد الله علي', phone: '=', residence: 'م الصدر', workplace: 'كاسب', center_info: 'مدرسه الاهله 307901', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'بنين محمد ياسين', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: 'مدرسه فاطمه بنت اسد 505402', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'حوراء محمد ياسين', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: 'مدرسه الصفوان 402901', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'سجاد حيدر فليح', phone: '=', residence: 'م الصدر', workplace: 'كاسب', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'كرار حيدر فليح', phone: '=', residence: 'م الصدر', workplace: 'كاسب', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'ابتهال موسى عليوي', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: 'مدرسه فاطمه بنت اسعد 505402', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'باقر محمد ياسين', phone: '=', residence: 'م الصدر', workplace: '-', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'نور الهدى سلام', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'سجاد محمد ياسين', phone: '=', residence: 'م الصدر', workplace: 'كاسب', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'سجاد محمد ياسين', phone: '=', residence: 'م الصدر', workplace: 'كاسب', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'زينب جميل داخل', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'ساره قاسم هاشم', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'حسن محمد ياسين', phone: '=', residence: 'م الصدر', workplace: 'منتسب', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'حسين محمد ياسين', phone: '=', residence: 'م الصدر', workplace: 'منتسب', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'غفران نجم عبد الله', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'علي محمد ياسين', phone: '=', residence: 'م الصدر', workplace: 'منتسب', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'وجدان حسن حسين', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'محمد ياسين محسن', phone: '03219011770', residence: 'م الصدر', workplace: 'متقاعد', center_info: 'مدرسه ام العماره 302901', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'حسن فالح جاسم', phone: '72208213770', residence: 'م الصدر', workplace: 'كاسب', center_info: 'مدرسه البشير 501902', station_number: '6', votes_count: 0 },
    { full_name: 'نور فلاح حسن', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: '=', station_number: null, votes_count: 0 },
    { full_name: 'وفاء حسن عبيد', phone: '=', residence: 'م الصدر', workplace: 'موظف', center_info: '=', station_number: null, votes_count: 0 },
    { full_name: 'بشرى حسن عبيد', phone: '=', residence: 'م الصدر', workplace: 'الكهرباء', center_info: '=', station_number: null, votes_count: 0 },
    { full_name: 'فاطمه فلاح حسن', phone: '=', residence: 'م الصدر', workplace: 'طالبه', center_info: '=', station_number: null, votes_count: 0 },
    { full_name: 'زهراء فلاح حسن', phone: '=', residence: 'م الصدر', workplace: 'طالب', center_info: '=', station_number: null, votes_count: 0 },
    { full_name: 'ازهار سعدون عبد الحسين', phone: '=', residence: 'م الصدر', workplace: 'طالب', center_info: '=', station_number: null, votes_count: 0 },
    { full_name: 'خالد محمد حسين', phone: '=', residence: 'م الصدر', workplace: 'كاسب', center_info: '=', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'علي فلاح حسن', phone: '11930000770', residence: 'م الصدر', workplace: 'موظف كهرباء', center_info: '=', station_number: '8', votes_count: 0 },
    { full_name: 'فلاح حسن عبيد', phone: '49453232770', residence: 'م الصدر', workplace: 'داخليه', center_info: 'مدرسه الجبل الجديد 109902', station_number: '8', votes_count: 0 },
    { full_name: 'صادق جبار حميد', phone: '=', residence: 'م الصدر', workplace: 'منتسب', center_info: 'مدرسه كميل بن زياد 301211', station_number: null, votes_count: 0 },
    { full_name: 'علي محمد جبار', phone: '42430750770', residence: 'م الصدر', workplace: 'موظف', center_info: 'مدرسه الابتعاج 501211', station_number: null, votes_count: 0 },
    { full_name: 'نور الهدى جبار عبد', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: 'مدرسه الرباب 201908', station_number: null, votes_count: 0 },
    { full_name: 'باقر جبار عبد', phone: '=', residence: 'م الصدر', workplace: 'كاسب', center_info: '=', station_number: null, votes_count: 0 },
    { full_name: 'كرار جبار عبد', phone: '=', residence: 'م الصدر', workplace: 'كاسب', center_info: '=', station_number: null, votes_count: 0 },
    { full_name: 'نبا جبار عبد', phone: '=', residence: 'م الصدر', workplace: 'ربه بيت', center_info: 'مدرسه علي الاكبر 200904', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'مرتضى عباس عوده', phone: '=', residence: 'م الصدر', workplace: 'موظف', center_info: 'مدرسه البشير 501902', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'مؤمل حميد عبد الله', phone: '=', residence: 'م الصدر', workplace: 'كاسب', center_info: 'مدرسه الرباب 201903', station_number: '2', votes_count: 0 },
    { full_name: 'مقتدى حسن عبد', phone: '=', residence: 'م الصدر', workplace: 'موظف تربيه', center_info: 'مدرسه الراوي 400903', station_number: null, votes_count: 0 },
    { full_name: 'علي حميد عبد الله', phone: '3384360177', residence: 'مدينه الصدر', workplace: 'موظف تربيه', center_info: 'مدرسه الربا ب 201902', station_number: null, votes_count: 0 },
    { full_name: 'سجاد جليل مذكور', phone: '=', residence: 'حي طارق', workplace: 'طالب', center_info: '=', station_number: '6', votes_count: 0 },
    { full_name: 'علي جليل مذكور', phone: '=', residence: 'حي طارق', workplace: 'طالب', center_info: '=', station_number: null, votes_count: 0 },
    { full_name: 'نور فاضل مذكور', phone: '46545451770', residence: 'حي طارق', workplace: 'ربه بيت', center_info: 'مدرسه التنميه 10093', station_number: null, votes_count: 0 },
    { full_name: 'فاطمه عبد خضير', phone: '=', residence: 'حي طارق', workplace: 'ربه بيت', center_info: '=', station_number: null, votes_count: 0 },
    { full_name: 'جليل مذكور عيسى', phone: '46545451770', residence: 'حي طارق', workplace: 'كاسب', center_info: 'مدرسه التنميه 10093', station_number: '2', votes_count: 0 },
  ];

  let created = 0;
  for (const p of personsData) {
    const existing = await db.persons.findFirst({ where: { full_name: p.full_name, leader_name: leaderName } });

    if (existing) {
      await db.persons.update({ where: { id: existing.id }, data: {
        residence: p.residence,
        phone: p.phone,
        workplace: p.workplace,
        center_info: p.center_info,
        station_number: p.station_number,
        votes_count: p.votes_count ?? 0,
        leader_id: leader.id,
      }});
    } else {
      await db.persons.create({ data: {
        leader_name: leaderName,
        leader_id: leader.id,
        full_name: p.full_name,
        residence: p.residence,
        phone: p.phone,
        workplace: p.workplace,
        center_info: p.center_info,
        station_number: p.station_number,
        votes_count: p.votes_count ?? 0,
      }});
      created += 1;
    }
  }

  console.log(`Finished seeding persons for leader '${leaderName}'. New created: ${created}`);
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
}).finally(() => db.$disconnect());
