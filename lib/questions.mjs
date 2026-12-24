// The question bank. Six kinds:
//   s  options run in order, so neighbours count as half agreement
//   c  separate choices, only the same answer agrees
//   m  choose several, scored by how much the two choices overlap
//   f  a fact about the person, plus which answers they accept in the other person
//   g  a fact only girls answer about themselves; boys say which answers they accept
//   b  the same, the other way round. The text after // is for someone who only says what they accept.
// "?" is the rule for asking it. It may only look at questions higher up:
//   ?live:0,3   I answered option 0 or 3        ?kids~1-3   I answered it, or accept it in the other person
//   On facts, ":" works for each half alone: "about me" follows my own answer, and "who I accept"
//   follows what I accept. "&" joins two rules; "/" means either one is enough.
// "^" before an option: only boys can give this answer about themselves.
// Scholars are listed A to Z with no group shown: never add one, and check names again before launch.
// "*" before an id: a core question, needed before the page opens. The rest are optional.
// "~" before an option: happy with every other answer.
// "#" and a colour after an option: shown as a colour circle beside the words.
// Ids are stored with people's answers: never reuse one, and never reorder options once live.
const BANK = {
  'About you': `
f *age | Your age | 18 to 21 | 22 to 25 | 26 to 29 | 30 to 34 | 35 to 39 | 40 to 49 | 50 or older
f *ownchoice | Is this marriage your own wish? | Yes, fully | Yes, with my family’s advice | I am still unsure
f familyok | Does your family agree to you marrying now? | Yes | They are still discussing it | Not yet
f *married | Your marital status | Never married | Divorced | Widowed | Marriage was annulled | ^Married now, looking for another wife
f *divorcedone ?married:1 | Is your divorce complete? // If they are divorced, how complete should the divorce be? | Yes, by religion and by law | By religion only | The case is still going on
g *iddah ?married:1-2 | Is your iddah finished? // If she was married before, is it fine if her iddah is not finished? | Yes, finished | Not yet
f marriedlong ?married:1-3 | How long did your earlier marriage last? // If they were married before, how long may that marriage have lasted? | Less than a year | 1 to 3 years | 4 to 10 years | More than 10 years
b *wifeknows ?married:4 | Does your present wife know you are looking? // If he is already married, does his wife know? | Yes, and she agrees | She knows but does not agree | She does not know
b *wifehomes ?married:4 | Where would your new wife live? // If he is already married, where would you live? | In her own separate home | In the same house
f *kids ?married:1-4 | How many children do you have? // If they were married before, how many children may they have? | None | One | Two | Three or more
f *kidslive ?kids:1-3 | Where do your children live? // If they have children, where may the children live? | With me | With their other parent | Shared between us | With grandparents or family | They are grown up
f *education | Your highest education | Up to 10th | Plus Two | Diploma or ITI | Degree | Master’s or higher | Professional degree, such as medicine, engineering or law
f field ?education:2-5 | What did you study? // If they studied after school, which field is fine? | Engineering or IT | Medicine or health | Commerce or management | Arts or languages | Science | Law | Teaching | Islamic studies | Trade or technical | Another field
f *job | What do you do now? | Studying | Private job | Government job | Business or self-employed | Working abroad | Religious teaching or service | Looking for work | At home
f studyends ?job:0 | When will your studies finish? // If they are studying, when should they finish? | Within a year | In 1 to 2 years | Later than that
f workland ?job:4 | Where do you work abroad? // If they work abroad, where may it be? | Gulf countries | Europe | North America | Another country
f homeleave ?job:4 | How often do you come home? // If they work abroad, how often should they come home? | Every few months | Once a year | Every two years or less
f takespouse ?job:4 | Can your wife or husband live with you there? // If they work abroad, should you be able to live there too? | Yes, from the start | Yes, after some time | No
f *livesin | Where do you live now? | Kerala | Another state in India | Gulf countries | Europe | North America | Another country
f region ?livesin:0 | Which part of Kerala? // If they live in Kerala, which part is fine? | Kasaragod or Kannur | Kozhikode or Wayanad | Malappuram | Palakkad or Thrissur | Ernakulam, Idukki or Kottayam | Alappuzha, Pathanamthitta, Kollam or Thiruvananthapuram
f tongue | Your main language at home | Malayalam | Urdu or Hindi | Tamil | Kannada | English | Arabic | Another language
f height | Your height | Under 150 cm | 150 to 159 cm | 160 to 169 cm | 170 to 179 cm | 180 cm or taller
f income ?job:1-5 | Your monthly income // If they are working, what monthly income is fine? | Under ₹25,000 | ₹25,000 to ₹50,000 | ₹50,000 to ₹1 lakh | Over ₹1 lakh | I prefer not to say
f debt | Do you have loans now? | None | Small and under control | A home or study loan | Large loans | I prefer not to say
f debtends ?debt:1-3 | When will your loans be paid off? // If they have loans, when should these be paid off? | Within a year | In 1 to 5 years | Later than that
f *smoke | Do you smoke or use tobacco? | Never | I stopped | Sometimes | Every day
f *alcohol | Do you drink alcohol or use drugs? | Never | I stopped completely | Sometimes
f betting | Do you bet or gamble, also online? | Never | I stopped completely | Sometimes
f legalcase | Do you have a court or police case now? | No | A property or civil matter | Another case | I will tell them directly
f quit ?smoke:2-3 | Are you ready to stop smoking? // If they smoke, should they be ready to stop? | Yes, before marriage | I am trying | I have no plan to stop
f duty | Do people at home depend on you? | No | I support my parents | I support brothers or sisters | I support several people
f familytype | What kind of home did you grow up in? | Parents and children only | Joint family | With one parent | With relatives or in a hostel
f fatherwork | What does or did your father do? | Business | Government job | Private job | Works or worked in the Gulf | Farming or fishing | Religious service | Daily wage work | Another kind of work
f brosis | How many brothers and sisters do you have? | None | One or two | Three or four | Five or more
f familyincome | How would you describe your family’s income? | Low | Lower middle | Middle | Upper middle | High | I prefer not to say`,
  'Your deen': `
f *group | Which path do you follow? | Just Muslim | Sunni (Samastha EK, Samastha AP, Dakshina and others) | Salafi or Mujahid (KNM, Markazudawa, Wisdom and others) | Jamaat-e-Islami | Tablighi Jamaat | Ahl-e-Hadith | Another path
f *sunnigroup ?group:1 | Which Sunni group are you closest to? // If they are Sunni, which groups are fine? | Samastha (EK) | Samastha (AP) | Dakshina Kerala Jamiyyathul Ulama | Kerala Samsthana Jamiyyathul Ulama | Another Sunni group | No particular group
f *salafigroup ?group:2 | Which Salafi or Mujahid group are you closest to? // If they are Salafi or Mujahid, which groups are fine? | KNM (Kerala Nadvathul Mujahideen) | KNM Markazudawa | Wisdom Islamic Organization | Another Salafi group | No particular group
f tariqa ?group:1 | Do you follow a Sufi tariqa? // If they are Sunni, is following a Sufi tariqa fine? | Yes | I respect it but do not follow one | No
f active ?group:1-6 | How active are you in your group? // How active may they be in their group? | I hold a role | I attend regularly | I attend sometimes | Only my family’s background
f *madhhab ?group:0-1,3-4,6 | Which madhhab do you follow? // If they follow a madhhab, which ones are fine? | Shafi‘i | Hanafi | Maliki | Hanbali | No particular one
f aqeedah ?group:0-1,3-4,6 | Which school of aqeedah do you follow? // If they are not Salafi, which schools of aqeedah are fine? | Athari | Ash‘ari | Maturidi | I am not sure | I prefer not to say
f *salah | Where do you usually pray the five daily prayers? | Always in the masjid | Mostly in the masjid | Both masjid and home | Mostly at home | Always at home | I miss some prayers | I do not pray regularly now
f *salahplan ?salah:5-6 | Are you trying to pray regularly? // If they do not pray regularly, what should their plan be? | Yes, I am working on it | I want to start | Not at present
f *recite | How well can you recite the Quran? | With full tajweed | With basic tajweed | I can read, without tajweed | I am learning to read | I cannot read it yet
f fasting | Do you fast in Ramadan? | Every fast I can | Most of them | A few | Not at present
f learnquran ?recite:2-4 | Do you want to improve your recitation? // If they do not recite with tajweed, should they want to improve? | Yes, I am learning now | Yes, after marriage | Not at present
f memorised | How much of the Quran have you memorised? | All of it | Several juz | About one juz | Some short surahs
f revise ?memorised:0-1 | How often do you revise what you memorised? // If they have memorised much of the Quran, how often should they revise it? | Every day | Every week | Rarely
f arabic | How much Arabic do you know? | I speak it well | I understand most of it | I understand a little | I can only read it
f religious | Your religious education | Basic madrasa | Higher madrasa | Islamic college or degree | Learning now | Very little
f dawah | Do you take part in religious work? | Not now | Teaching | Da‘wah | Helping a masjid or organisation
f born | How did you come to Islam? | Born in a Muslim family | I accepted Islam later
f sincewhen ?born:1 | How long ago did you accept Islam? // If they accepted Islam later, how long ago should it be? | Less than a year | 1 to 5 years | More than 5 years
f accepted ?born:1 | Does your family accept your Islam? // If they accepted Islam later, what about their family? | Yes, they support me | They accept it slowly | They are against it | They do not know
f familydeen | How practising is your family? | Very practising | Mostly practising | A little | Not practising | My family is not Muslim
g *hijabnow | What do you wear outside the home? // What should she wear outside the home? | Niqab | Hijab with loose clothes | Hijab | Head covered sometimes | No head covering
g hijabplan ?hijabnow:3-4 | Do you want to wear hijab regularly? // If she does not wear hijab regularly, what should her plan be? | Yes, soon | Yes, in time | I have not decided | No
b *beardnow | How do you keep your beard? // How should he keep his beard? | Left to grow | Slightly trimmed | Trimmed short | No beard`,
  'As husband and wife': `
b *homeoffer | Where can your wife live after the nikah? // Which home should he be able to offer? | A separate home of our own | A private floor or part of my family’s home | A room in my family’s home | With me abroad or in another city | Not arranged yet
b *dowryask | Will you or your family expect gold, money or property from her family? // What may he or his family expect from your family? | Nothing at all | Only what they give freely, without asking | We hope for something | Yes, it is expected
b provide | How will you support your wife? // How should he be able to support you? | Fully from my own income | From my income, with my parents’ help for now | We would need both incomes | I need some time to be ready
b mahrready | How will you pay the mahr? // How should he pay the mahr? | In full at the nikah | Part at the nikah, the rest by an agreed date | I need time to arrange it
b parentscare | Will your wife be expected to care for your parents? // What may he expect about caring for his parents? | No, that is my duty | Only what she offers herself | Some help each day | Yes, mostly her
b hchores | What housework do you do now? // What housework should he be doing already? | I cook and clean regularly | I help when asked | Very little, but I will learn | I do not expect to do it
b hgaze | How do you deal with women who are not your mahram? // How should he deal with women who are not his mahram? | I keep my distance | Only necessary, polite talk | Friendly, with limits | I do not think much about it
b birthhelp | Will you be with your wife through pregnancy and birth? // How involved should he be in pregnancy and birth? | Yes, I will arrange my work around it | As much as my work allows | Mostly her family will help her
b temper | Has anger ever made you push or hit someone at home? // Is it fine if anger has ever made him push or hit someone at home? | Never | Once, and I changed | More than once
b morewives ?married:0-3 | Do you plan to have more than one wife? // If he is not married now, what may he plan about a second wife? | No | I have not thought about it | Possibly, later
g *waliknows | Does your wali agree to this search? // What about her wali’s agreement? | Yes, he agrees | He knows, but has not agreed yet | He does not know yet | I have no Muslim wali, so a qazi would act for me
g *relocate | Where can you move after marriage? // Where should she be able to move? | Anywhere, also abroad | Anywhere in India | Within Kerala | Only close to my parents | Not until I finish my studies or job
g herplans | What do you plan to do after marriage? // What may she plan to do after marriage? | Work outside the home | Work from home | Study further | Take care of the home | I have not decided
g inlawcare | How do you feel about helping to care for his parents? // How should she feel about helping to care for your parents? | I would gladly help | I will share it with others | Only sometimes | I prefer not to
g ownparents | Do your parents need your support after marriage? // If her parents need her support after marriage, how much is fine? | No | Some money each month | Regular care or visits | Both money and care
g gchores | What housework do you do now? // What housework should she be doing already? | I cook and clean regularly | I help when asked | Very little, but I will learn | I do not expect to do it
g hermahram | How would you be with his brothers and other men in the family? // How should she be with your brothers and other men in the family? | Full hijab and distance | Hijab, with normal polite talk | Relaxed, like my own family
g covermore ?hijabnow:1-4 | Would you cover more after marriage if he asked? // If she does not wear niqab, what should she say about covering more? | Yes | We would talk and agree | No, I am settled in how I dress`,
  'Looks and style': `
s lookmatter | How important are looks to you? | Very important | Important, after deen and character | Not important
s attraction | When should you feel attracted to each other? | From the first meeting | It can grow with time | It does not matter to me
f looks | How would you describe your looks? // Which looks are fine? | Attractive | Pleasant | Simple | I prefer not to say
f skintone | Your skin colour // Which skin colours are fine? | Very fair #F6DCC6 | Fair #EBC19D | Wheatish #D7A273 | Light brown #B97F52 | Brown #935F3A | Dark brown #6A4128 | Dark #452A1B | I prefer not to say
f build | Your body build | Slim | Average | Athletic | Broad | Heavy
c heightgap | What height difference do you prefer? | The husband is taller | About the same height | The wife is taller | ~It does not matter to me
f glasses | Do you wear glasses or contact lenses? // Is it fine if they wear glasses or contact lenses? | No | Glasses for reading only | Contact lenses | Glasses all the time
f lenspower ?glasses:1-3 | How strong is your eye power? // If they wear glasses or lenses, what eye power is fine? | Up to 3 | 3 to 6 | Above 6 | I am not sure
f marks | Do you have scars, marks or a skin condition that people can see? // Are scars, marks or a skin condition fine? | No | Small ones | Yes, easy to see | I will tell them directly
b hairnow | How is your hair? // How may his hair be? | Full | Thinning | Mostly bald
b hisdress | What do you wear most days? // What may he wear most days? | Thobe or mundu | Shirt and trousers | Jeans and T-shirt | A uniform or formal wear
g herdress | What style do you wear most days outside? // What style may she wear most days outside? | Abaya or pardah | Churidar or kurti | Saree | Modest western clothes
s grooming | How important are neat clothes and a good smell? | Very important | Important | I do not think about it much
s homedress | How often should you dress up for each other at home? | Every day | Sometimes | Comfort comes first
s clothes | How do you buy clothes? | Simple and low cost | Good quality, not often | Brands and new fashion
s saylook | How much say should you have in how the other dresses? | We choose together | We give ideas only | Each person decides
s bodychange | What if looks change with age, illness or children? | It changes nothing for me | We should stay fit together | It would bother me
s editphotos | What about edited or filtered photos before marriage? | Never | Small changes are fine | It does not matter
f familylook | Will your family comment on skin colour, weight or height? // What may their family say about skin colour, weight or height? | No, never | Perhaps, but I will stop it | Yes, it matters to them`,
  'Practices': `
c *mawlidp | What about Mawlid programmes? | I take part | I do not take part | ~Either is fine with me
c qunut | What about qunut in the Fajr prayer? | We should recite it | We should not recite it | ~Either is fine with me
c congdua | What about dua together after the prayer? | Together with the imam | Each person alone | ~Either is fine with me
c tarawih | How many rakats of tarawih do you pray? | 20 | 8 | ~Either is fine with me
c ziyarah ?group:0-1,3-4,6 | What about visiting maqams? | I visit them | I visit graves only to remember death | I avoid it | ~Either is fine with me
c tawassul ?group:0-1,3-4,6 | What do you believe about tawassul through prophets and saints? | I accept it | I do not accept it | ~I leave this to scholars
c dhikrgroup | What about group dhikr, ratib or swalath gatherings? | I take part | I prefer to do dhikr alone | ~Either is fine with me
c afterdeath | What about gatherings on fixed days after a death? | We should hold them | We should not hold them | ~Follow each family’s way
c amulets | What about written amulets? | Acceptable if from the Quran | Not acceptable | ~I have no strong view
s *womenmasjid | Should the wife pray at the masjid? | Yes, regularly | Jumu‘ah, Eid or tarawih only | Better at home
c khutbah | Which language do you prefer for the Friday khutbah? | Arabic only | Malayalam with Arabic | ~Either is fine with me
c eidday | Which day should we begin Ramadan and Eid? | With our local qazi or group | With Makkah | ~With whoever we live among
c madhhabrule ?group:0-1,3-4,6 | How should we follow a madhhab? | Keep to one madhhab | Follow the evidence, not one madhhab | ~Either is fine with me
s changegroup | Should one of you move to the other’s group after marriage? | Not needed | Only if they want to | Yes, we should be the same
c whichmasjid | If your groups differ, which masjid should you go to? | Each to their own | The husband’s | The nearest one | ~Any masjid
s prayother | Would you pray behind an imam of another group? | Yes, in any masjid | Only when needed | I prefer my own group’s masjid`,
  'Learning and voices': `
m scholars | Whose talks or guidance do you follow in Kerala? | Abdul Hakeem Azhari | Abdul Majeed Swalahi | Abdul Malik Salafi | Abdussamad Pookkottur | Bahauddeen Muhammed Nadwi | C. Muhammad Faizy | C.P. Umer Sullami | E. Sulaiman Musliyar | Faisal Moulavi | Hameed Faizy Ambalakkadavu | Hussain Madavoor | Hussain Salafi | Jifri Muthukkoya Thangal | Kanthapuram A.P. Aboobacker Musliyar | Khaleel Bukhari Thangal | M.M. Akbar | Mujahid Balussery | P. Mujeeb Rahman | P.N. Abdul Latheef Madani | Perod Abdurahman Saqafi | Sheikh Muhammad Karakunnu | Simsarul Haq Hudawi | T. Arifali | T.K. Ashraf | T.P. Abdulla Koya Madani | Thodiyoor Muhammed Kunju Moulavi | ~Others, or no one in particular
m worldscholars | Which English speakers do you listen to? | Mufti Menk | Nouman Ali Khan | Omar Suleiman | Yasir Qadhi | Assim Al-Hakeem | Bilal Philips | Yasmin Mogahed | Hamza Yusuf | ~Others, or none
m reciters | Which reciters do you like to listen to? | Mishary Alafasy | Abdul Rahman Al-Sudais | Maher Al-Muaiqly | Saad Al-Ghamdi | Yasser Al-Dosari | Mahmoud Khalil Al-Husary | Abdul Basit Abdus Samad | Muhammad Siddiq Al-Minshawi | ~Others, or no favourite
m learnby | How do you like to learn the deen? | Classes at a masjid or college | Books | Talks on YouTube | Podcasts or audio | Online courses | Study circles with friends | From family | ~Any way
m studytopics | Which subjects interest you most? | Quran and tafsir | Hadith | Fiqh | Aqeedah | Seerah and history | Arabic | Family and character | Da‘wah | ~All of them
s talkstime | How often do you listen to Islamic talks? | Every day | Every week | Now and then
s debates | What about debates between groups? | I follow them closely | Only to learn | I stay away from them
c fatwafrom | Who should answer our fatwa questions? | Scholars of the husband’s group | Scholars of the wife’s group | A scholar we both agree on | ~Any qualified scholar`,
  'Faith': `
s *prayer | How should daily prayer fit into your home? | All five, together when possible | All five, each in their own way | Still working towards it | A private matter
s *learning | How much Islamic learning do you want as a couple? | Regular classes or study | Now and then | Only when we need an answer
s *dress | How should decisions about dress be made? | Follow a clear religious standard | Agree on it together | Each person decides
s *music | What about music and films at home? | Avoid them | Some, chosen carefully | No problem
c *differ | If you follow different scholars or groups? | We should follow the same | Differences are fine with respect | ~I do not mind at all
s quran | How often should the Quran be read at home? | Every day | Every week | Mostly in Ramadan | When each person wishes
s ramadan | How do you want to spend Ramadan? | Mostly in worship | Worship and family | Fasting with normal routine
s sunnahfast | What about voluntary fasting? | Regularly | On special days | Rarely
s mosque | How often should the husband pray at the mosque? | Every prayer when possible | Once or twice a day | Mostly on Fridays
s mixing | What about mixed gatherings of men and women? | Avoid them | Family events only | Fine with good manners
s charity | How much should we give in charity? | A fixed part of income every month | Zakat and some extra | Zakat only
s hajj | When would you like to go for Umrah or Hajj? | As soon as we can | After a few years | Later in life
s photography | What do you believe about photos of people? | Not allowed | Only when needed | Fine
c learnfrom | Who should your home learn the deen from? | A local ustad or scholar | Scholars of our own group | Different trusted scholars | Mostly online classes | ~Any trusted source
c fiqh | How should you settle a religious question? | Ask a scholar we both trust | Follow the family’s way | Study it ourselves | ~Any of these
s media | What should be watched at home? | Islamic or educational only | Anything decent | Each person decides`,
  'Family': `
c *live | Where should you live after marriage? | With the husband’s parents | Near family, in our own home | In our own home anywhere | ~I am open to any of these
s distance | How far apart may the two family homes be? | The same district | Anywhere in Kerala | Any distance
s kitchen ?live:0,3 | If you live with his parents, how much privacy do you need? | A separate floor or kitchen | Our own room is enough | Everything shared is fine
s livelong ?live:0 | How long should you live with his parents? | Always | Some years | Only until we have our own home
s visits | How often should you visit both families? | Every week | About once a month | On special occasions
s *advice | How much should parents take part in your decisions? | In most big decisions | As advice only | We decide by ourselves
s *parents | Who should care for ageing parents? | They live with us | We share it with brothers and sisters | We help from a distance
s guests | How open should your home be to guests? | Always open | Open with some notice | Mostly private
c wifehome | How often should the wife stay at her parents’ home? | Whenever she wants | A few days each month | A few times a year | ~We can decide later
s inlaws | What if there is a problem with in-laws? | Each speaks to their own parents | We speak to them together | Elders should settle it
s support | What about giving money to parents? | A fixed amount every month | When they need it | Only in an emergency
s defend | What if your parents criticise your wife or husband? | Defend them kindly | Stay neutral | Parents come first
s siblings | How much should we help brothers and sisters? | Whenever they ask | When it is important | They should manage by themselves
s equal | Should both families be treated the same? | Exactly the same | Mostly the same | The husband’s family comes first
s secrets | What can be shared with parents about your marriage? | Almost anything | Only serious matters | Nothing without agreeing first
c festival | Where should Eid be spent? | With the husband’s family | Shared between both families | At our own home | ~Anywhere together
s relatives | Can relatives stay for a long time? | Yes, always welcome | For some weeks | Only short visits`,
  'Children': `
s *children | When would you like to have children? | Soon after marriage | After a year or two | After several years | I do not want children
c *number ?children:0-2 | How many children would you like? | None or one | Two or three | Four or more | ~Whatever comes
s *school ?children:0-2/kids~1-3 | What kind of schooling do you prefer? | Islamic school | Regular school with madrasa | Regular school only
s *discipline ?children:0-2/kids~1-3 | How should children be raised? | Clear, firm rules | Rules with a lot of talking | Plenty of freedom
c madrasa ?children:0-2/kids~1-3 | Which madrasa would you choose for your children? | Samastha (EK) board | Samastha (AP) board | Dakshina Kerala board | KNM board | Another Salafi madrasa | Jamaat-e-Islami’s Majlis board | At home or online | ~Any good madrasa
s teachgroup ?children:0-2/kids~1-3 | If your groups differ, what should children be taught? | Both ways, with respect | What we agree on together | One way only
s screens ?children:0-2/kids~1-3 | How much phone and screen time for children? | Almost none | Limited each day | Their choice as they grow
s care ?children:0-2 | Who should look after young children? | Both parents equally | Mostly the mother, with the father’s help | Mostly the mother | Grandparents or childcare
s planning ?children:0-2 | What about family planning? | We plan together | Only for health reasons | Better not to plan
c nochild ?children:0-2 | What if children do not come easily? | Try medical treatment | Consider raising an orphan | Accept it with patience | ~Decide together then
s daughters ?children:0-2/kids~1-3 | Should sons and daughters have the same chances? | Exactly the same | Mostly the same | Different roles
s medium ?children:0-2/kids~1-3 | What language should children learn in? | Malayalam | Both | English
s pressure ?children:0-2/kids~1-3 | How much should you push children in studies? | High marks matter | Do their best | Follow their interests
s birth ?children:0-2 | Where should the wife stay after childbirth? | At her parents’ home | Some time in both homes | At our own home
s vaccines ?children:0-2/kids~1-3 | What about vaccines for children? | All that are recommended | Only what is required | I prefer to avoid them
c *stepkids ?kids~1-3 | How should children from an earlier marriage be raised? | As our own, living with us | By both sides together | Mainly by their other parent | ~We can decide together
s stepcontact ?kids~1-3 | How much contact should they have with their other parent? | Free and regular | On agreed days | As little as possible
s stepcost ?kids~1-3 | Who should pay for children from an earlier marriage? | We share it | Mostly their own parent | Only their own parent`,
  'Work and study': `
s *wifework | Should the wife work after marriage? | Yes, she should have a career | If she wants to | Only from home | Only if we need the income | Better to stay at home
c wifejob ?wifework:0-3 | What kind of work suits the wife? | Teaching, health or government | Work from home or own business | Women-only workplace | ~Any halal work
s *study | What about further study after marriage? | Support it fully | After settling down | Better finished before marriage
s studycost ?study:0-1 | Who should pay for study after marriage? | The husband | We share it | Her parents or a scholarship
c *abroad | How do you feel about living abroad? | I want to | For a few years only | I want to stay in my home country | ~I am open to either
c whichland ?abroad:0,1,3 | Which place would you prefer abroad? | Gulf countries | Europe or UK | North America | Australia or New Zealand | ~Any good place
s homevisit ?abroad:0,1,3 | How often should you visit home from abroad? | Every few months | Once a year | Every two years or less
s *apart | What if work means living apart for a while? | Acceptable for years | Acceptable for some months | We should always live together
c apartstay ?apart:0-1 | Where should the wife stay while you live apart? | With his parents | With her parents | In our own home | ~Wherever she is comfortable
s ambition | How important is career growth? | One of the main things | Important, but family first | A steady life is enough
s hours | What about long working hours? | Fine when needed | Only for a short time | Family time must be protected
s business | What about leaving a job to start a business? | Support it | Only with savings and a plan | Prefer a steady job
s office ?wifework:0-3 | Is it fine for the wife to work with men? | Yes | In a respectful workplace | Women-only or work from home
s nightwork | What about night shifts or work travel? | Fine for both | Sometimes | Better to avoid
s workkids ?wifework:0-3&children:0-2 | Should the wife work when children are small? | Yes, with good childcare | Part-time or from home | After the children start school | Better not to
c move | Who should move for a better job? | We follow the husband’s job | We follow the better chance | Nobody should have to move | ~We can decide later
s homeland ?abroad:0,1,3 | If you live abroad, when should you return? | Within a few years | When children start school | Later in life | No plan to return`,
  'Money': `
s spend | How do you like to handle money? | Save first | Balance saving and enjoying | Enjoy it now
s *accounts | How should money be managed in marriage? | Everything together | A shared part and a private part | Each manages their own
s *loans | How do you feel about loans with interest? | Never | Only for a real need | Fine when affordable
c loanfor ?loans:1-2 | What would be a good enough reason for such a loan? | A house | Study | Business | Only an emergency | ~Any useful need
s earner | Who should pay for the home? | The husband alone | Mostly the husband | Both share it
s wifemoney ?wifework:0-3 | What about the wife’s own income? | It is fully hers | She may help if she wants | It goes to the home
s bigspend | When should you ask each other before buying? | For almost everything | For big things only | No need to ask
s openmoney | Should you know each other’s income and debts? | Everything | The main facts | Each keeps it private
s homebuy | What about owning a house? | As soon as possible | When we can without pressure | Renting is fine
s invest | How should savings be used? | Keep them safe | Some safe, some invested | Take risks for growth
s lifestyle | What standard of living do you want? | Simple | Comfortable | Luxury
s lend | What about lending money to friends or family? | Help freely | Only small amounts | Better not to
s inherit | How should inheritance be handled? | Strictly by Islamic shares | By Islamic shares, with gifts during life | As the family agrees
s zakatplan | How should zakat be handled? | We calculate it together each year | Each handles their own | The husband handles it all
s allowance | Should the wife get a personal monthly amount? | Yes, always | If she has no income | Not needed`,
  'Wedding': `
s *gifts | What do you think about dowry from the bride’s family? | Never acceptable | Only gifts given freely | It is a normal custom
s *wedding | What size of wedding do you want? | Very simple | Medium | Large
c *agegap | What age gap do you prefer? | About the same age | Husband 1 to 4 years older | Husband 5 to 9 years older | Husband 10 or more years older | Wife older | ~Age gap does not matter
s when | How soon do you want to marry? | Within 3 months | Within 6 months | Within a year | After a year or more
s ready | What must be ready before the nikah? | Only the two of us and our families | A steady income | A steady income and a home
s mahr | What kind of mahr do you prefer? | Simple | Moderate | High
c mahrtype | What form should the mahr take? | Gold | Money | Property | Something meaningful, such as teaching or a book | ~Anything we agree on
s gold | How much gold should there be at the wedding? | None or very little | A moderate amount | A lot
c paywedding | Who should pay for the wedding? | The husband’s side | Each side pays for its own events | Shared equally | ~We can decide later
s meet | How should you get to know each other before nikah? | A few meetings with family present | Calls and meetings with family knowing | Freely, over some months
s photoshare | When may your photo be shared with the other family? | Before the first meeting | After both families are interested | We meet in person, no photos
s istikhara | How should the final decision be made? | Istikhara and family advice | Family advice first | Our own decision
s engaged | How long should there be between nikah and living together? | None | Some weeks | Some months | A year or more
s photos | What about wedding photos and videos? | None | Family only, kept private | Fine to share
c photoby ?photos:1-2 | Who should take the photos? | Family members | A woman for the women’s side | ~Any photographer
s functions | What about events such as mehndi and reception? | Nikah and a simple meal only | One or two events | All the usual events
c seating | How should guests be seated at the wedding? | Men and women in separate halls | Separate sides of one hall | Families together | ~As the hosts arrange
s weddingmusic | What about music at the wedding? | None | Duff or nasheed only | Fine
c nikahby | Who should conduct the nikah? | The mahallu qazi or khatib | A scholar of our own group | A family elder | ~Any qualified person
s conditions | What about written conditions in the nikah contract? | Yes, they are useful | If either of us asks | Not needed
s register | When should the marriage be legally registered? | At once | Within some months | Only if needed`,
  'Home life': `
s *chores | Who should do the housework? | Shared equally | Shared by who has time | Mostly the wife
s helper | What about paid help at home? | Yes, if we can | Sometimes | Prefer to do it ourselves
s tidy | How tidy should your home be? | Always neat | Reasonably clean | I do not worry about it
s sleep | When do you like to sleep and wake? | Early to bed, up at Fajr | Normal hours | Late nights
c place | What kind of place do you want to live in? | City | Small town | Village | ~Anywhere
s pets | How do you feel about pets? | I want one | Outside or cats only | No pets
c petkind ?pets:0-1 | Which pet would be fine? | Cat | Birds or fish | Farm animals | ~Any of these
s *decide | How should big decisions be made? | Together, always | Together, but the husband decides if we disagree | Mostly the husband`,
  'Food': `
f diet | What do you eat? | Everything halal | Mostly vegetarian | Vegetarian | A special diet for health
s cooking | Who should cook? | Both | Whoever is free | Mostly the wife
s eatout | How often should you eat out or order food? | Rarely | A few times a month | Every week
s meals | How important is eating together? | Every day | When we can | Not important
m foods | Which foods do you enjoy? | Kerala rice meals | Malabar biryani and snacks | Arabic food, such as mandi | North Indian | Chinese | Dosa, puttu and other tiffin | Pizza, burgers and pasta | Grills and barbecue | Salads and healthy food | ~I enjoy everything
m proteins | What do you like to eat most? | Fish and seafood | Chicken | Beef | Mutton | Eggs | Vegetables and pulses | ~All of these
s spice | How spicy do you like your food? | Very spicy | Medium | Mild
s sweets | How much do you like sweets? | A lot | Sometimes | I avoid sugar
f cookskill | How well can you cook? | Very well | Everyday food | A few simple things | I cannot cook yet
s halalout | Where are you happy to eat out? | Only places I know are halal | I ask first | Any place, if I choose fish or vegetables
s nonveg | How often do you eat meat or fish? | Every day | A few times a week | Rarely
s newfood | Do you like trying new food? | Yes, always | Sometimes | I like what I know
f allergy | Do you have a food allergy or special diet? | No | A mild one | A serious one
s fastfood | How often do you eat fast food? | Often | Sometimes | Almost never
c tea | Tea or coffee? | Tea | Coffee | Neither | ~Both
s sharedplate | How do you like family meals? | All together, sharing food | Together, with our own plates | Each when hungry`,
  'Interests': `
m hobbies | What do you enjoy in your free time? | Reading | Cooking or baking | Gardening | Sports | Travel | Photography | Art, design or calligraphy | Writing | Gaming | Technology | Cars and bikes | Crafts or sewing | ~A little of everything
m sports | Which sports do you like? | Football | Cricket | Badminton | Swimming | Gym or running | Cycling | Martial arts | Horse riding | ~None, or any
m trips | What kind of trips do you like? | Umrah and Islamic history | Hills and nature | Beaches | Cities and shopping | Adventure | Visiting relatives | ~Any trip
m watching | What do you like to watch? | Islamic content | News | Sports | Documentaries | Comedy | Films and series | Cooking and lifestyle | ~Very little
m books | What do you like to read? | Quran and Islamic books | Novels and stories | Biographies | Science and business | News and magazines | ~I read little, or anything
m speaks | Which languages can you speak? | Malayalam | English | Arabic | Hindi or Urdu | Tamil | Kannada | Another language
m apps | Which apps do you use often? | WhatsApp only | Instagram | YouTube | Facebook | Snapchat | X | ~It does not matter
m helpwork | What kind of service would you like to do together? | Teaching children | Helping the poor | Palliative or patient care | Masjid work | Da‘wah | Environment | ~Any good work
s sharehobby | How important is having the same interests? | Very | A few are enough | Not important`,
  'Your nature': `
f morning | When are you at your best? | Early morning | Daytime | Late evening
f plan | How do you like to do things? | I plan ahead | Some planning | I decide as I go
f newthings | How do you feel about change? | I look for new things | I like some change | I like things to stay the same
f people | How are you with new people? | I talk easily | I need a little time | I am quiet
f calm | How do you react under pressure? | I stay calm | I worry, but manage | I get upset easily
f anger | What happens when you are angry? | I calm down quickly | I go quiet | I raise my voice, then regret it | I stay angry for long
f showfeel | How do you share feelings? | Openly | With close people | I keep them inside
f duty2 | How do you handle responsibilities? | I finish them early | I finish on time | I often need a reminder
f giving | When others disagree with you, what do you do? | I usually give way | I look for a middle way | I hold my position
f humour | How serious are you? | I joke a lot | A good balance | Mostly serious
f jealous | How do you handle jealousy? | I trust easily | I ask, then trust | I find it hard
f trait | Which word describes you best? | Kind | Patient | Hard-working | Cheerful | Calm | Honest and direct | Creative | Responsible`,
  'Understanding each other': `
c *argue | What do you do when you disagree? | Talk about it at once | Take time, then talk | Ask an elder to help
s social | How do you feel about social media? | Keep our life off it | Share a little | Share freely
s spousepics ?social:1-2 | What about posting photos of each other? | Never | Only to close contacts | Fine
s *phones | What about each other’s phones? | Open to each other | Open if asked | Private
s friends | How much time should each of you have with friends? | Often | Sometimes | Rarely
s opposite | What about friends of the opposite gender? | Not acceptable | Work or study only | Fine with clear limits
s past | How much should you share about the past? | Everything important | Only what affects our marriage | Leave the past behind
s feelings | How do you show care? | With words, often | With actions | Quietly
s alone | How much time alone do you need? | Very little | Some every day | A lot
s sorry | After an argument, what matters most? | Say sorry quickly | Talk until it is clear | Let it pass quietly
s counsel | What if there is a serious problem? | See a counsellor | Ask family elders | Keep it between us
s trustbreak | What if trust is badly broken? | Try to repair it with help | It depends on what happened | Better to separate
s angerrule | What rule should you have for arguments? | No raised voices, ever | A break when it gets heated | No fixed rule
s familyknow | Should parents know about your arguments? | Never | Only if it is serious | Yes, they can help
s expect | What matters most in a wife or husband? | Deen and character | Character and understanding | A comfortable life together
s goingout | Should you tell each other where you are going? | Always | Usually | Not needed
s surprise | How important are birthdays and anniversaries? | Celebrate them | A small wish is enough | Prefer not to celebrate
s second | What do you think about a second marriage for the husband? | Never acceptable | Only in a rare situation, with agreement | Acceptable
c secondneeds ?second:1-2 | What must there be for a second marriage? | The first wife’s agreement | Equal homes and money | Both of these | ~What our scholars advise
s contact | How often should you talk during the day? | Many times | Once or twice | Only when needed`,
  'Lifestyle': `
s *smoking | How do you feel about smoking? | Not acceptable | I would prefer not | It does not matter to me
s smokehome ?smoking:1-2 | If one of you smokes, what is the rule? | Never at home or near children | Outside only | No rule
c weekend | What does a good free day look like? | Quiet at home | With family | Going out or travelling | ~Any of these
s travel | How often would you like to travel? | Several times a year | Once a year | Rarely
s fitness | How important is exercise? | Every day | A few times a week | Not important
s outgoing | How social are you? | I love company | Depends on the day | I prefer quiet
s wifetravel | Can the wife travel without her husband? | Yes, when needed | With family or a group | Only with her husband or a mahram
s drive | Should the wife drive? | Yes | If she wants to | Prefer not
s volunteer | What about time for community work? | A regular part of life | Now and then | Home comes first
s politics | What about active political work? | Fine | Interest only | Prefer to stay away
s gaming | What about gaming and long hours online? | Avoid | A little to relax | Fine`,
  'Health': `
s *healthtell | When should health conditions be shared? | Before the families agree | Before the nikah | Only if the other person asks
f condition | Do you have a health condition a spouse should know about? | No | Yes, under control | Yes, it needs regular care | I will tell them directly
s *healthtest | What about health tests before marriage, such as thalassaemia? | Both should do them | Only if a doctor advises | Not needed
f disability | Do you have a physical disability? // Is a physical disability fine? | No | Yes, a mild one | Yes, and I need some help | I will tell them directly
f snore | Do you snore or have trouble sleeping? // Is it fine if they snore or have trouble sleeping? | No | Sometimes | Often
f carrier | Have you been tested for thalassaemia? | Yes, clear | Yes, I am a carrier | Not tested yet
s mental | How do you see care for mental health? | As normal as any other care | Only when serious | Prefer to keep it in the family
c illness | If one of you becomes seriously ill? | We care for each other ourselves | Family shares the care | We get professional help | ~Whatever is needed
s doctor | Does the doctor’s gender matter? | Same gender always | Same gender when possible | The best doctor
s insurance | What about health insurance? | Yes | Only an interest-free or takaful type | Not needed`,
};
// The same question, said to the person who reads it: first a boy, then a girl. Only the words change.
// The answers keep their order and meaning, so both are still compared. "." keeps an answer as it is above.
const SAID = `
heightgap | . | I am taller | . | She is taller | . || . | He is taller | . | I am taller | .
saylook | How much say should you and your wife have in how the other dresses? || How much say should you and your husband have in how the other dresses?
womenmasjid | Should your wife pray at the masjid? || Do you want to pray at the masjid?
whichmasjid | . | . | Mine | . | . || . | . | My husband’s | . | .
fatwafrom | . | Scholars of my group | Scholars of my wife’s group | . | . || . | Scholars of my husband’s group | Scholars of my group | . | .
mosque | How often do you want to pray at the mosque? || How often should your husband pray at the mosque?
live | . | With my parents | . | . | . || . | With my husband’s parents | . | . | .
kitchen | If you both live with your parents, how much privacy should you have? || If you live with his parents, how much privacy do you need?
livelong | How long should you both live with your parents? || How long should you live with his parents?
wifehome | How often may your wife stay at her parents’ home? || How often do you want to stay at your parents’ home? | Whenever I want | . | . | .
equal | . | . | . | My family comes first || . | . | . | My husband’s family comes first
defend | What if your parents criticise your wife? || What if your parents criticise your husband?
festival | . | With my family | . | . | . || . | With my husband’s family | . | . | .
care | . | . | Mostly my wife, with my help | Mostly my wife | . || . | . | Mostly me, with my husband’s help | Mostly me | .
birth | Where should your wife stay after childbirth? || Where do you want to stay after childbirth? | At my parents’ home | . | .
wifework | Should your wife work after marriage? || Do you want to work after marriage? | Yes, I want a career | If I feel like it | . | . | I prefer to stay at home
wifejob | What kind of work would suit your wife? || What kind of work would suit you?
studycost | . | I will | . | . || . | My husband | . | My parents or a scholarship
apartstay | Where should your wife stay while you live apart? | With my parents | . | . | . || Where do you want to stay while you live apart? | . | With my parents | . | Wherever I am comfortable
office | Is it fine for your wife to work with men? || Is it fine for you to work with men?
workkids | Should your wife work when children are small? || Do you want to work when children are small?
move | . | We follow my job | . | . | . || . | We follow my husband’s job | . | . | .
earner | . | I alone | Mostly me | . || . | My husband alone | Mostly my husband | .
wifemoney | What about your wife’s own income? || What about your own income? | It is fully mine | I may help if I want | .
zakatplan | . | . | . | I handle it all || . | . | . | My husband handles it all
allowance | Should your wife get a personal monthly amount? || Should you get a personal monthly amount? | . | If I have no income | .
gifts | . || What do you think about dowry from your family?
agegap | . | . | I am 1 to 4 years older | I am 5 to 9 years older | I am 10 or more years older | She is older | . || . | . | He is 1 to 4 years older | He is 5 to 9 years older | He is 10 or more years older | I am older | .
paywedding | . | My side | . | . | . || . | My husband’s side | . | . | .
chores | . | . | . | Mostly my wife || . | . | . | Mostly me
decide | . | . | Together, but I decide if we disagree | Mostly me || . | . | Together, but my husband decides if we disagree | Mostly my husband
cooking | . | . | . | Mostly my wife || . | . | . | Mostly me
expect | What matters most to you in a wife? || What matters most to you in a husband?
second | What do you think about taking a second wife? || What if your husband wants a second wife?
secondneeds | . || . | My agreement | . | . | .
wifetravel | Can your wife travel without you? | . | . | Only with me or a mahram || Can you travel without your husband? | . | . | Only with my husband or a mahram
drive | Should your wife drive? || Do you want to drive? | . | If I feel like it | .
homeoffer | . || . | . | A private floor or part of his family’s home | A room in his family’s home | With him abroad or in another city | .
dowryask | . || . | . | Only what my family gives freely, without asking | He hopes for something | .
provide | . || . | Fully from his own income | From his income, with his parents’ help for now | . | He needs some time to be ready
mahrready | . || . | . | . | He needs time to arrange it
parentscare | . || . | No, that is his duty | Only what I offer myself | . | Yes, mostly me
hchores | . || . | He cooks and cleans regularly | He helps when asked | Very little, but he will learn | He does not expect to do it
hgaze | . || . | He keeps his distance | . | . | He does not think much about it
birthhelp | . || . | Yes, he arranges his work around it | As much as his work allows | Mostly my family will help me
temper | . || . | . | Once, and he changed | .
morewives | . || . | . | He has not thought about it | .
waliknows | . | . | . | . | She has no Muslim wali, so a qazi would act for her || .
relocate | . | . | . | . | Only close to her parents | Not until she finishes her studies or job || .
herplans | . | . | . | . | . | She has not decided || .
inlawcare | . | She would gladly help | She will share it with others | . | She prefers not to || .
gchores | . | She cooks and cleans regularly | She helps when asked | Very little, but she will learn | She does not expect to do it || .
hermahram | . | . | . | Relaxed, like her own family || .
covermore | . | . | . | No, she is settled in how she dresses || .
hijabplan | . | . | . | She has not decided | . || .`;
const said = Object.fromEntries(SAID.trim().split('\n').map((line) => {
  const [boy, girl] = line.split('||').map((side) => side.split('|').map((x) => x.trim())), id = boy.shift();
  return [id, { boy, girl }];
}));
const TONE = / (#[0-9A-F]{6})$/;
export const QUESTIONS = Object.entries(BANK).flatMap(([area, lines]) => lines.trim().split('\n').map((line) => {
  const [head, words, ...raw] = line.split('|').map((x) => x.trim()), [kind, name, rule] = head.split(' ');
  const [text, seek] = words.split('//').map((x) => x.trim()), at = (mark) => raw.findIndex((o) => o.startsWith(mark));
  const when = rule?.slice(1).split('/').map((any) => any.split('&').map((r) => {
    const [, id, how, list] = /^(\w+)([:~])([\d,-]+)$/.exec(r);
    return { id, how, in: list.split(',').flatMap((x) => { const [a, b = a] = x.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); }) };
  }));
  return { id: name.replace('*', ''), area, text, options: raw.map((o) => o.replace(/^[~^]/, '').replace(TONE, '')), core: name.startsWith('*'),
    ...(raw.some((o) => TONE.test(o)) && { tones: raw.map((o) => TONE.exec(o)?.[1] ?? null) }), ...(kind === 's' && { scale: true }), ...(kind === 'm' && { multi: true }), ...('fgb'.includes(kind) && { fact: true }), ...(seek && { seek }), ...('gb'.includes(kind) && { of: kind === 'g' ? 'girl' : 'boy' }),
    ...(at('~') >= 0 && { any: at('~') }), ...(at('^') >= 0 && { boysOnly: at('^') }), ...(when && { when }), ...(said[name.replace('*', '')] && { said: said[name.replace('*', '')] }) };
}));
export const CORE = QUESTIONS.filter((q) => q.core);
