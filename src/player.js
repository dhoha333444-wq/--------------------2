(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const video = $('#lesson-video');
  const state = {
    timeline: null,
    activeCheckpoint: null,
    passedCheckpoints: new Set(),
    previousTime: 0,
    quizIndex: 0,
    quizAnswers: Array(10).fill(null),
    resultVisible: false
  };

  const checkpointQuestions = {
    'checkpoint-3': {
      prompt: 'أي عبارة تصف التصميم التعليمي؟',
      options: [
        'عملية منهجية تترجم مبادئ التعلم والتعليم إلى محددات للأنشطة والمواد التعليمية.',
        'اختيار جهاز رقمي واحد لعرض المحتوى داخل الصف.',
        'تنفيذ الأنشطة التعليمية دون تخطيط أو تحديد أهداف.',
        'قياس التحصيل في نهاية المقرر فقط.'
      ], correct: 0,
      feedback: 'التصميم التعليمي تخطيط منهجي يصل مبادئ التعلم بالأنشطة والمواد والمنظومة التعليمية، وليس مجرد اختيار وسيلة منفردة.'
    },
    'checkpoint-4': {
      prompt: 'أي خيار يمثل خطوات التصميم التسع الواردة في المقرر، لا مراحل ADDIE الخمس؟',
      options: [
        'التحليل، التصميم، التطوير، التنفيذ، التقويم.',
        'تحديد الهدف، تحليل المحتوى، تحديد السلوك المدخلي، كتابة الأهداف الأدائية، تطوير الاختبارات محكية المرجع، تطوير الاستراتيجيات، تنظيم المحتوى، تطوير المواد واختبارها، وتصميم التقويم التكويني وتنفيذه.',
        'التطوير، التنفيذ، التقويم، الاعتماد، النشر.',
        'تحديد الاحتياج، اختيار الجهاز، عرض الدرس، إنهاء النشاط، رصد الحضور.'
      ], correct: 1,
      feedback: 'الإجابة الصحيحة هي القائمة التفصيلية ذات الخطوات التسع. أما التحليل والتصميم والتطوير والتنفيذ والتقويم فهي المراحل الخمس لنموذج ADDIE.'
    },
    'checkpoint-8': {
      prompt: 'أنتج المصمم مادة تعليمية ثم راجعها واختبرها قبل استخدامها. ما المرحلة؟',
      options: ['التحليل', 'التصميم', 'التطوير', 'التنفيذ'], correct: 2,
      feedback: 'هذه مرحلة التطوير: تتحول فيها الخطط إلى مواد ووسائط، ثم يُنتج المحتوى ويُراجع ويُختبر. التنفيذ هو تطبيقها في البيئة الفعلية، والتقويم يقيس الفاعلية والجودة.'
    }
  };

  const finalQuestions = [
    {q:'ما الوصف الأدق للتصميم التعليمي؟', options:['عملية منهجية تربط مبادئ التعلم والتعليم بتخطيط الأنشطة والمواد والمنظومات التعليمية.','طريقة لعرض المحتوى عبر جهاز واحد فقط.','اختبار ختامي لقياس الحفظ دون تخطيط مسبق.','مجموعة وسائط منفصلة لا ترتبط بأهداف.'], answer:0, feedback:'التصميم التعليمي عملية منهجية تصل مبادئ التعلم بالتطبيق وتساعد على تخطيط المنظومات بكفاءة وفاعلية.'},
    {q:'أي مما يأتي من أوجه أهمية التصميم التعليمي المذكورة في الدرس؟', options:['إلغاء الحاجة إلى التواصل بين المشاركين.','توجيه انتباه المتعلم نحو الأهداف وتوفير الوقت والجهد.','ضمان نجاح كل متعلم دون استثناء.','استبدال جميع استراتيجيات التدريس بأداة واحدة.'], answer:1, feedback:'من أوجه أهميته توجيه الانتباه للأهداف، وزيادة احتمال نجاح المعلم، وتوفير الوقت والجهد، وتحسين التنسيق.'},
    {q:'ما الخطوة الأولى في قائمة الخطوات التسع؟', options:['تنظيم المحتوى التعليمي.','تطوير المواد التعليمية واختبارها.','تحديد الهدف التعليمي.','تصميم التقويم التكويني وتنفيذه.'], answer:2, feedback:'تبدأ قائمة الخطوات التسع بتحديد الهدف التعليمي، ثم تحليل المحتوى وتحديد السلوك المدخلي.'},
    {q:'أي خطوة تلي تحليل المحتوى في التسلسل المعروض للخطوات التسع؟', options:['تحديد السلوك المدخلي.','تطوير استراتيجيات التعليم.','تصميم التقويم الختامي.','تنفيذ المواد التعليمية.'], answer:0, feedback:'بعد تحليل المحتوى يأتي تحديد السلوك المدخلي، ثم كتابة الأهداف الأدائية.'},
    {q:'كيف يصف الدرس العلاقة بين خطوات التصميم التعليمي التسع؟', options:['خطوات متداخلة ومتفاعلة، وليست جزرًا منفصلة.','مراحل منفصلة لا يؤثر بعضها في بعض.','قائمة لا تتضمن تقويمًا.','خطوات تطبق بترتيب عشوائي دائمًا.'], answer:0, feedback:'يعرض الدرس الخطوات بوصفها متداخلة ومتفاعلة، ولكل منها وظيفة في بناء عملية تعليمية منظمة.'},
    {q:'ما المقصود بنموذج التصميم التعليمي؟', options:['قائمة أجهزة تقنية مستخدمة في الصف.','تصور أو إطار منظم يوضح خطوات التصميم والعلاقات بينها.','مادة تعليمية نهائية جاهزة للاستخدام فقط.','اختبار تحصيلي دون صلة ببقية العملية.'], answer:1, feedback:'النموذج إطار منظم يبين خطوات التصميم والعلاقات بينها، وقد يختلف عن غيره في البساطة والتعقيد والترتيب.'},
    {q:'كم مرحلة مترابطة يتضمن نموذج ADDIE؟', options:['ثلاث مراحل.','أربع مراحل.','خمس مراحل.','تسع مراحل.'], answer:2, feedback:'يتكون ADDIE من خمس مراحل: التحليل، التصميم، التطوير، التنفيذ، والتقويم.'},
    {q:'أي إجراء يندرج ضمن مرحلة التحليل في ADDIE؟', options:['إنتاج الوسائط التعليمية واختبارها.','دراسة احتياجات التعلم وخصائص المتعلمين والسياق والموارد والقيود.','تطبيق المادة في البيئة الفعلية ومتابعة تقدم المتعلمين.','قياس جودة المادة بعد التطبيق فقط.'], answer:1, feedback:'التحليل يدرس الاحتياجات والأهداف والمحتوى وخصائص المتعلمين والسياق والبيئة وما يتصل بهما من موارد وقيود.'},
    {q:'أين تُنتج المواد والوسائط التعليمية ثم تُراجع وتُختبر؟', options:['التحليل.','التصميم.','التطوير.','التنفيذ.'], answer:2, feedback:'في التطوير تتحول الخطط إلى مواد ووسائط، ويُنتج المحتوى ثم يراجع ويختبر.'},
    {q:'ما وظيفة التقويم الختامي كما يعرضها الدرس؟', options:['تحديد خصائص المتعلمين قبل التخطيط.','تنظيم المحتوى قبل كتابة الأهداف.','قياس فاعلية المادة وجودتها بعد التطبيق والاستفادة من النتائج في قرار اعتمادها أو تعديلها.','إنتاج الوسائط التعليمية قبل مراجعتها.'], answer:2, feedback:'يأتي التقويم الختامي بعد التطبيق لقياس الفاعلية والجودة، وتستخدم نتائجه لاتخاذ قرار الاعتماد أو التعديل.'}
  ];
  const STORAGE_KEY = 'instructional-design-final-quiz-v1';

  function toArabicDigits(value) {
    return String(value).replace(/\d/g, (digit) => '٠١٢٣٤٥٦٧٨٩'[Number(digit)]);
  }
  function formatTime(seconds) {
    const safe = Math.max(0, Math.floor(Number(seconds) || 0));
    return `${toArabicDigits(String(Math.floor(safe / 60)).padStart(2, '0'))}:${toArabicDigits(String(safe % 60).padStart(2, '0'))}`;
  }
  function saveQuiz() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.quizAnswers)); } catch (_) { /* storage may be unavailable */ }
  }
  function loadQuiz() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (Array.isArray(saved) && saved.length === 10) {
        state.quizAnswers = saved.map((answer, i) => Number.isInteger(answer) && answer >= 0 && answer < finalQuestions[i].options.length ? answer : null);
      }
    } catch (_) { /* ignore invalid or unavailable storage */ }
  }

  async function loadTimeline() {
    const response = await fetch('assets/timeline.json');
    if (!response.ok) throw new Error('تعذر تحميل ملف التوقيت.');
    state.timeline = await response.json();
    $('#duration-time').textContent = formatTime(state.timeline.durationSeconds);
    $('#progress-track').setAttribute('aria-valuemax', String(state.timeline.durationSeconds));
    $('#checkpoint-markers').innerHTML = state.timeline.checkpoints.map(cp => {
      const position = (cp.time / state.timeline.durationSeconds) * 100;
      return `<span class="checkpoint-marker" style="left:${position}%" title="محطة بعد المشهد ${toArabicDigits(cp.afterScene)}"></span>`;
    }).join('');
    updatePlayerUI(0);
  }

  function getScene(time) {
    if (!state.timeline) return null;
    return state.timeline.scenes.find(scene => time >= scene.start && time < scene.end) || state.timeline.scenes[state.timeline.scenes.length - 1];
  }
  function updatePlayerUI(time) {
    const total = video.duration && Number.isFinite(video.duration) ? video.duration : (state.timeline?.durationSeconds || 510);
    const bounded = Math.max(0, Math.min(time || 0, total));
    const percent = total ? (bounded / total) * 100 : 0;
    $('#progress-fill').style.width = `${percent}%`;
    $('#progress-thumb').style.left = `${percent}%`;
    $('#current-time').textContent = formatTime(bounded);
    $('#progress-track').setAttribute('aria-valuenow', String(Math.floor(bounded)));
    const scene = getScene(bounded);
    if (scene) {
      const id = toArabicDigits(String(scene.id).padStart(2, '0'));
      $('#scene-number').textContent = id;
      $('#scene-title').textContent = scene.title;
      $('#scene-caption').textContent = `المشهد ${toArabicDigits(scene.id)} — ${scene.title}`;
      $('#control-caption').textContent = `المشهد ${toArabicDigits(scene.id)} من ١٠`;
    }
  }

  function setPlaying(playing) {
    $('#play-toggle').classList.toggle('is-playing', playing);
    $('#play-toggle').setAttribute('aria-label', playing ? 'إيقاف مؤقت' : 'تشغيل الفيديو');
    $('#play-toggle').title = playing ? 'إيقاف مؤقت' : 'تشغيل';
  }
  function togglePlay() {
    if ($('#checkpoint-overlay').hidden === false) return;
    if (video.paused) {
      const promise = video.play();
      if (promise && typeof promise.catch === 'function') promise.catch(() => {
        $('#fallback-note').textContent = 'أضف video/lesson.mp4 لتشغيل الفيديو النهائي';
        setPlaying(false);
      });
    } else video.pause();
  }
  function showCheckpoint(checkpoint) {
    state.activeCheckpoint = checkpoint;
    video.pause();
    try { if (Math.abs(video.currentTime - checkpoint.time) > 0.25) video.currentTime = checkpoint.time; } catch (_) { /* media may not be loaded yet */ }
    setPlaying(false);
    updatePlayerUI(checkpoint.time);
    const question = checkpointQuestions[checkpoint.questionId];
    const index = state.timeline.checkpoints.findIndex(item => item.id === checkpoint.id) + 1;
    $('#checkpoint-step').textContent = `${toArabicDigits(String(index).padStart(2, '0'))} / ٠٣`;
    $('#checkpoint-title').textContent = question.prompt;
    $('#checkpoint-options').innerHTML = '';
    $('#checkpoint-feedback').hidden = true;
    $('#checkpoint-actions').hidden = true;
    question.options.forEach((option, i) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'answer-option';
      button.innerHTML = `<span class="option-letter">${['أ','ب','ج','د'][i]}</span><span class="option-text"></span><span class="option-check" aria-hidden="true"></span>`;
      button.querySelector('.option-text').textContent = option;
      button.addEventListener('click', () => answerCheckpoint(i));
      $('#checkpoint-options').append(button);
    });
    $('#checkpoint-overlay').hidden = false;
    const firstOption = $('#checkpoint-options button');
    if (firstOption) firstOption.focus();
  }
  function answerCheckpoint(selected) {
    const checkpoint = state.activeCheckpoint;
    if (!checkpoint) return;
    const question = checkpointQuestions[checkpoint.questionId];
    const buttons = [...$('#checkpoint-options').querySelectorAll('button')];
    buttons.forEach((button, i) => {
      button.disabled = true;
      if (i === question.correct) button.classList.add('is-correct');
      else if (i === selected) button.classList.add('is-incorrect');
    });
    const correct = selected === question.correct;
    const feedback = $('#checkpoint-feedback');
    feedback.classList.toggle('feedback-good', correct);
    feedback.classList.toggle('feedback-try', !correct);
    feedback.innerHTML = `<strong>${correct ? 'إجابة صحيحة' : 'ليست الإجابة الصحيحة'}</strong><span></span>`;
    feedback.querySelector('span').textContent = question.feedback;
    feedback.hidden = false;
    $('#checkpoint-actions').hidden = false;
    $('#resume-video').focus();
  }
  function resumeFromCheckpoint() {
    if (!state.activeCheckpoint) return;
    state.passedCheckpoints.add(state.activeCheckpoint.id);
    state.activeCheckpoint = null;
    $('#checkpoint-overlay').hidden = true;
    togglePlay();
  }
  function replayCheckpointSegment() {
    if (!state.activeCheckpoint) return;
    const checkpoint = state.activeCheckpoint;
    state.passedCheckpoints.delete(checkpoint.id);
    $('#checkpoint-overlay').hidden = true;
    state.activeCheckpoint = null;
    try { video.currentTime = checkpoint.segmentStart; } catch (_) { return; }
    state.previousTime = checkpoint.segmentStart;
    const promise = video.play();
    if (promise && typeof promise.catch === 'function') promise.catch(() => setPlaying(false));
  }

  function renderQuiz() {
    const question = finalQuestions[state.quizIndex];
    const selected = state.quizAnswers[state.quizIndex];
    const body = $('#quiz-body');
    body.innerHTML = '';
    const heading = document.createElement('h3');
    heading.className = 'quiz-question';
    heading.innerHTML = `<span class="question-count">${toArabicDigits(String(state.quizIndex + 1).padStart(2, '0'))}</span>`;
    const text = document.createElement('span'); text.textContent = question.q; heading.append(text);
    body.append(heading);
    const options = document.createElement('div'); options.className = 'quiz-options';
    question.options.forEach((option, i) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'quiz-option';
      button.setAttribute('aria-pressed', String(selected === i));
      button.innerHTML = `<span class="option-letter">${['أ','ب','ج','د'][i]}</span><span class="option-text"></span><span class="option-check" aria-hidden="true"></span>`;
      button.querySelector('.option-text').textContent = option;
      if (selected === i) button.classList.add('is-selected');
      button.addEventListener('click', () => {
        state.quizAnswers[state.quizIndex] = i;
        saveQuiz(); renderQuiz();
      });
      options.append(button);
    });
    body.append(options);
    const answered = state.quizAnswers.filter(answer => answer !== null).length;
    $('#quiz-progress-label').textContent = `السؤال ${toArabicDigits(state.quizIndex + 1)} من ١٠`;
    $('#quiz-answered-label').textContent = `${toArabicDigits(answered)} من ١٠ أُجيب عنها`;
    $('#quiz-progress-fill').style.width = `${(answered / 10) * 100}%`;
    $('#quiz-prev').disabled = state.quizIndex === 0;
    $('#quiz-next').textContent = state.quizIndex === 9 ? 'عرض النتيجة' : 'التالي ←';
    $('#quiz-next').disabled = false;
    $('#quiz-dots').innerHTML = '';
    finalQuestions.forEach((_, i) => {
      const dot = document.createElement('button'); dot.type = 'button'; dot.className = 'quiz-dot';
      dot.classList.toggle('current', i === state.quizIndex);
      dot.classList.toggle('done', state.quizAnswers[i] !== null);
      dot.setAttribute('aria-label', `الانتقال إلى السؤال ${toArabicDigits(i + 1)}`);
      dot.setAttribute('aria-current', String(i === state.quizIndex));
      dot.textContent = toArabicDigits(i + 1);
      dot.addEventListener('click', () => { state.quizIndex = i; renderQuiz(); });
      $('#quiz-dots').append(dot);
    });
  }
  function scoreQuiz() {
    return state.quizAnswers.reduce((score, answer, i) => score + (answer === finalQuestions[i].answer ? 1 : 0), 0);
  }
  function renderResult() {
    state.resultVisible = true;
    $('#quiz-body').hidden = true;
    $('#quiz-nav').hidden = true;
    $('#quiz-progress-head').hidden = true;
    $('.quiz-progress').hidden = true;
    const score = scoreQuiz();
    const result = $('#quiz-result'); result.hidden = false; result.innerHTML = '';
    const hero = document.createElement('div'); hero.className = 'result-hero';
    hero.innerHTML = `<div class="score-orb"><span>${toArabicDigits(score)}</span><small>/ ١٠</small></div><div class="result-title"><span class="eyebrow"><span class="eyebrow-line"></span> اكتمل الاختبار</span><h3>${score >= 8 ? 'أحسنت، فهم راسخ' : score >= 5 ? 'تقدم جيد، واصل المراجعة' : 'خطوة أخرى نحو الإتقان'}</h3><p>نتيجتك ${toArabicDigits(score)} من ١٠. راجع الإجابات والتغذية الراجعة أدناه.</p></div>`;
    result.append(hero);
    const reviewTitle = document.createElement('h4'); reviewTitle.className = 'review-heading'; reviewTitle.textContent = 'مراجعة الإجابات'; result.append(reviewTitle);
    finalQuestions.forEach((question, i) => {
      const item = document.createElement('article'); item.className = 'review-item';
      const isCorrect = state.quizAnswers[i] === question.answer;
      const answerText = state.quizAnswers[i] === null ? 'لم تتم الإجابة' : question.options[state.quizAnswers[i]];
      item.innerHTML = `<div class="review-item-head"><span class="review-num">${toArabicDigits(i + 1)}</span><strong></strong><span class="review-status ${isCorrect ? 'ok' : 'no'}">${isCorrect ? 'صحيح' : 'للمراجعة'}</span></div><p class="review-prompt"></p><p class="review-answer"><b>إجابتك:</b> <span></span></p><p class="review-correct"><b>الإجابة الصحيحة:</b> <span></span></p><p class="review-feedback"></p>`;
      item.querySelector('.review-item-head strong').textContent = `السؤال ${toArabicDigits(i + 1)}`;
      item.querySelector('.review-prompt').textContent = question.q;
      item.querySelector('.review-answer span').textContent = answerText;
      item.querySelector('.review-correct span').textContent = question.options[question.answer];
      item.querySelector('.review-feedback').textContent = question.feedback;
      result.append(item);
    });
    const actions = document.createElement('div'); actions.className = 'result-actions';
    const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'button-secondary'; edit.textContent = 'مراجعة وتعديل الإجابات';
    edit.addEventListener('click', () => { state.resultVisible = false; $('#quiz-result').hidden = true; $('#quiz-body').hidden = false; $('#quiz-nav').hidden = false; $('#quiz-progress-head').hidden = false; $('.quiz-progress').hidden = false; state.quizIndex = 0; renderQuiz(); $('.quiz-dialog').scrollTop = 0; });
    const retry = document.createElement('button'); retry.type = 'button'; retry.className = 'button-primary'; retry.textContent = 'إعادة المحاولة';
    retry.addEventListener('click', () => { state.quizAnswers = Array(10).fill(null); saveQuiz(); state.quizIndex = 0; state.resultVisible = false; $('#quiz-result').hidden = true; $('#quiz-body').hidden = false; $('#quiz-nav').hidden = false; $('#quiz-progress-head').hidden = false; $('.quiz-progress').hidden = false; renderQuiz(); $('.quiz-dialog').scrollTop = 0; });
    actions.append(edit, retry); result.append(actions); $('.quiz-dialog').scrollTop = 0;
  }
  function openQuiz() {
    state.resultVisible = false; state.quizIndex = 0;
    $('#quiz-result').hidden = true; $('#quiz-body').hidden = false; $('#quiz-nav').hidden = false; $('#quiz-progress-head').hidden = false; $('.quiz-progress').hidden = false;
    $('#quiz-overlay').hidden = false; document.body.classList.add('modal-open'); renderQuiz(); $('#close-quiz').focus();
  }
  function closeQuiz() { $('#quiz-overlay').hidden = true; document.body.classList.remove('modal-open'); $('#start-test').focus(); }

  function init() {
    loadQuiz();
    loadTimeline().catch((error) => { $('#fallback-note').textContent = error.message; });
    video.addEventListener('loadedmetadata', () => { $('#duration-time').textContent = formatTime(video.duration); updatePlayerUI(video.currentTime); });
    video.addEventListener('canplay', () => { $('#video-fallback').classList.add('video-ready'); $('#fallback-note').textContent = ''; });
    video.addEventListener('timeupdate', () => {
      const now = video.currentTime;
      updatePlayerUI(now);
      if (state.timeline && !state.activeCheckpoint) {
        const hit = state.timeline.checkpoints.find(cp => !state.passedCheckpoints.has(cp.id) && state.previousTime < cp.time && now >= cp.time);
        if (hit) showCheckpoint(hit);
      }
      state.previousTime = now;
    });
    video.addEventListener('play', () => setPlaying(true));
    video.addEventListener('pause', () => setPlaying(false));
    video.addEventListener('ended', () => { setPlaying(false); updatePlayerUI(state.timeline?.durationSeconds || video.currentTime); $('#start-test').classList.add('test-ready'); });
    $('#play-toggle').addEventListener('click', togglePlay);
    $('#mute-toggle').addEventListener('click', () => {
      video.muted = !video.muted;
      $('#mute-toggle').classList.toggle('is-muted', video.muted);
      $('#mute-toggle').setAttribute('aria-label', video.muted ? 'إلغاء كتم الصوت' : 'كتم الصوت');
    });
    $('#fullscreen-toggle').addEventListener('click', async () => {
      const frame = $('#video-frame');
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else if (frame.requestFullscreen) await frame.requestFullscreen();
      } catch (_) { /* fullscreen may be unavailable in embedded contexts */ }
    });
    $('#progress-track').addEventListener('click', (event) => {
      if (!state.timeline || $('#checkpoint-overlay').hidden === false) return;
      const rect = event.currentTarget.getBoundingClientRect();
      const fraction = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      video.currentTime = fraction * (video.duration || state.timeline.durationSeconds);
    });
    $('#progress-track').addEventListener('keydown', (event) => {
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key) || !state.timeline) return;
      event.preventDefault();
      const total = video.duration || state.timeline.durationSeconds;
      if (event.key === 'Home') video.currentTime = 0;
      else if (event.key === 'End') video.currentTime = total;
      else video.currentTime = Math.max(0, Math.min(total, video.currentTime + (event.key === 'ArrowRight' ? 5 : -5)));
    });
    $('#resume-video').addEventListener('click', resumeFromCheckpoint);
    $('#replay-segment').addEventListener('click', replayCheckpointSegment);
    $('#start-test').addEventListener('click', openQuiz);
    $('#close-quiz').addEventListener('click', closeQuiz);
    $('#quiz-overlay').addEventListener('click', (event) => { if (event.target === $('#quiz-overlay')) closeQuiz(); });
    $('#quiz-prev').addEventListener('click', () => { state.quizIndex = Math.max(0, state.quizIndex - 1); renderQuiz(); });
    $('#quiz-next').addEventListener('click', () => {
      if (state.quizIndex < 9) { state.quizIndex += 1; renderQuiz(); return; }
      const unanswered = state.quizAnswers.findIndex(answer => answer === null);
      if (unanswered !== -1) { state.quizIndex = unanswered; renderQuiz(); const msg = document.createElement('div'); msg.className = 'quiz-inline-notice'; msg.setAttribute('role','status'); msg.textContent = 'أجب عن جميع الأسئلة قبل عرض النتيجة.'; $('#quiz-body').prepend(msg); return; }
      renderResult();
    });
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !$('#quiz-overlay').hidden) closeQuiz(); });
  }

  init();
})();
