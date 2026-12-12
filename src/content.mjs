/**
 * All copy for SubFix, in Korean and English.
 * The build turns this into static pages and passes the tool strings to the browser.
 */

export const SITE = {
  brand: 'SubFix',
  brandKo: '자막클린',
  domain: 'https://subfix-kr.vercel.app',
  gumroad: 'https://hongsam0.gumroad.com/l/subfix-pro',
  price: '$9',
};

export const PRICE = '$9';

export const UI = {
  ko: {
    navTool: '자막 보정',
    navGuide: '가이드',
    langSwitch: 'English',
    openTool: 'SubFix 열기',
    faqTitle: '자주 묻는 질문',
    howTitle: '이렇게 동작해요',
    related: '함께 보면 좋은 가이드',
    privacyH: '자막 파일은 브라우저 밖으로 나가지 않습니다',
    privacyP:
      'SRT·VTT 파일은 이 브라우저 안에서만 읽고 고칩니다. 서버로 보내는 요청은 라이선스 확인 한 가지뿐이고, 자막 내용은 전송되지 않습니다.',
  },
  en: {
    navTool: 'Subtitle fix',
    navGuide: 'Guides',
    langSwitch: '한국어',
    openTool: 'Open SubFix',
    faqTitle: 'Frequently asked',
    howTitle: 'How it works',
    related: 'Guides worth reading',
    privacyH: 'Your subtitle file never leaves this browser',
    privacyP:
      'SRT and VTT files are read and repaired inside this browser. The only request we ever send is the optional license check — never your subtitles.',
  },
};

export const TOOL = {
  ko: {
    title: 'SubFix — SRT·VTT 자막 겹침·싱크·줄바꿈 자동 보정',
    desc:
      'SRT·VTT 자막을 끌어다 놓으면 겹치는 타임코드, 역전된 시간, 어색한 줄바꿈을 1초 만에 고칩니다. 싱크를 밀고 당기고 SRT·VTT·TXT로 변환하세요. 로그인 없이 브라우저에서만 처리합니다.',
    kicker: '파일은 브라우저 안에서만 · 서버 전송 0건',
    h1: '겹치고 밀린 자막, 끌어다 놓으면 1초 만에 정리돼요',
    lead:
      'SRT·VTT 자막을 올리면 겹치는 타임코드, 역전된 시간, 어색한 줄바꿈을 자동으로 고쳐요. 싱크를 한 번에 밀고, SRT·VTT·TXT로 바꾸는 것도 클릭 한 번이면 끝이에요.',
    heroCtaDemo: '예시 자막으로 1초 체험',
    heroCtaUpload: '내 자막 올리기',
    heroNote: '무료 · 카드 없이 · 앞 30큐까지 보정·저장',
    values: [
      ['🧩', '겹침·역전 자동 보정', '시간이 겹치거나 뒤집힌 큐를 바로잡아요'],
      ['⏱', '싱크 밀기·당기기', '+500ms처럼 전체를 한 번에 옮겨요'],
      ['🔁', 'SRT·VTT·TXT 변환', '대본과 자막을 서로 바꿔요'],
    ],
    panel: {
      title: '자막 점검 결과',
      badge: '1초 완료',
      files: ['예시-강의.srt'],
      cols: ['#', '타임코드', '자막'],
      rows: [
        ['1', '00:00:01,000', '안녕하세요. 오늘은 자막을…'],
        ['2', '00:00:04,800', '겹친 시간을 4.8초로 밀었어요'],
        ['3', '00:00:08,500', '역전된 시간을 바로잡았어요'],
      ],
      foot: '고친 문제',
      footValue: '겹침 2 · 역전 1',
    },
    rail: ['자막 올리기', '자동 점검', '내려받기'],
    steps: [
      '편집 프로그램에서 SRT나 VTT 자막을 내보내요. TXT 대본도 타임코드를 붙여 자막으로 만들어요.',
      '끌어다 놓으면 겹치는 시간·역전된 시간·긴 줄·빈 큐를 찾아 자동으로 고쳐요. 원본은 바뀌지 않아요.',
      '싱크가 밀렸다면 +500ms처럼 옮기고, SRT·VTT·TXT 중 원하는 형식으로 바로 받아요.',
    ],
    faq: [
      ['자막을 서버로 올리나요?', '아니요. SRT·VTT 파일은 이 브라우저 안에서만 읽고 고칩니다. 서버로 보내는 요청은 라이선스 확인 한 가지뿐이고, 자막 내용은 전송되지 않아요.'],
      ['어떤 파일이 되나요?', 'SRT(.srt)와 VTT(.vtt), 그리고 타임코드가 없는 대본(.txt)을 읽어요. TXT는 글자 수에 맞춰 시간을 붙여 자막으로 만들어 줍니다.'],
      ['겹치는 시간은 어떻게 고치나요?', '앞 큐가 끝난 뒤로 뒤 큐의 시작을 밀고, 큐 길이는 그대로 유지해요. 역전된 시간(end ≤ start)은 최소 길이만큼 늘려 바로잡습니다.'],
      ['줄바꿈 기준을 바꿀 수 있나요?', '네. 한 줄 최대 글자를 한글 18자, 영문 42자로 기본 설정했고 직접 바꿀 수 있어요. 두 줄을 넘으면 큐를 나눠 시간을 비율로 배분합니다.'],
      ['왜 무료는 30큐까지인가요?', '무료는 앞 30큐까지 보정하고 내려받을 수 있어요. 30큐를 넘는 파일 전체 저장과 변환은 Pro($9 평생)입니다.'],
      ['원본 파일이 바뀌나요?', '아니요. 원본은 그대로 두고, 고친 결과를 새 파일로 내려받습니다. 다운로드한 파일은 원하는 이름으로 저장하세요.'],
    ],
    upload: {
      title: '자막 파일 올리기',
      hint: 'SRT · VTT · TXT',
      drop: '자막 파일을 여기에 끌어다 놓으세요',
      or: '또는 눌러서 선택',
      hintLine: 'Premiere · Final Cut · 유튜브 스튜디오에서 내보낸 자막',
      folderHint: '한 파일씩 올리면 돼요',
      reading: '읽는 중…',
      progress: '{i}/{n} 읽는 중 — {name}',
      progressDone: '{n}개 파일을 읽었습니다',
      empty: {
        title: '아직 올린 자막이 없어요',
        body: '내 자막이 없다면 예시로 먼저 확인해 보세요. 1초면 결과까지 볼 수 있어요.',
      },
      errors: {
        unsupported: 'SRT·VTT·TXT만 읽을 수 있어요. 자막 프로그램에서 내보낸 파일인지 확인해 주세요.',
        empty: '파일이 비어 있어요. 자막이 들어 있는 파일을 다시 선택해 주세요.',
        noCues: '자막 큐를 찾지 못했어요. “00:00:01,000 --> 00:00:03,000” 형식의 줄이 있는지 확인해 주세요.',
        broken: '타임코드를 읽지 못했어요. 줄이 깨졌다면 원본에서 다시 내보낸 뒤 올려 주세요.',
        size: '파일이 너무 커요. 10MB 이하 자막 파일을 올려 주세요.',
        generic: '파일을 읽지 못했어요. 다른 형식으로 내보낸 뒤 다시 시도해 주세요.',
      },
    },
    demo: {
      bannerTitle: '예시 자막으로 점검 중',
      bannerBody: '겹침 2건, 역전 1건, 음수 시간 1건, 중복 1건, 빈 큐 1건, 긴 줄 6건이 들어 있어요.',
      reset: '지우고 내 자막 올리기',
      loaded: '예시 자막을 불러왔습니다',
    },
    result: {
      title: '보정 결과',
      hint: '원본은 그대로, 결과만 새 파일로',
      kpi: {
        total: '자막 큐',
        fixed: '고친 문제',
        remaining: '남은 문제',
        span: '자막 길이',
      },
      kpiNote: '한 줄 최대 {maxChars}자 · {maxLines}줄 기준',
      issuesTitle: '찾은 문제',
      issuesLead: '아래 항목을 자동으로 고쳤어요. 남은 문제가 0이면 그대로 받으면 됩니다.',
      noIssues: '겹침·역전·긴 줄·빈 큐를 찾지 못했어요. 이 자막은 이미 깔끔합니다.',
      issueNames: {
        negative: '음수 타임코드',
        reversed: '역전된 시간',
        overlap: '겹치는 시간',
        short: '너무 짧은 큐',
        long: '긴 줄',
        empty: '빈 큐',
        duplicate: '중복 자막',
        spacing: '공백·줄바꿈',
        untimed: '타임코드 없음',
        split: '큐 분할',
      },
      table: {
        num: '#',
        time: '타임코드',
        text: '자막',
        status: '상태',
      },
      changed: '고침',
      unchanged: '그대로',
      previewTitle: '보정된 자막 미리보기',
      previewLead: '처음 {n}개 큐를 보여드려요. 받은 파일에는 전체가 들어 있어요.',
      moreCues: '{n}개 큐가 더 있어요',
      options: {
        title: '보정 기준',
        maxChars: '한 줄 최대 글자',
        maxCharsHint: '한글 18자 · 영문 42자가 읽기 좋아요',
        maxLines: '한 큐 최대 줄 수',
        apply: '다시 보정',
        changed: '기준을 바꿔 다시 보정했어요',
      },
      shift: {
        title: '싱크 밀기·당기기',
        lead: '전체 또는 선택한 구간의 시간을 ms 단위로 옮겨요. 음수는 앞으로 당깁니다.',
        ms: '이동량 (ms)',
        from: '시작 큐',
        to: '끝 큐',
        apply: '적용',
        reset: '싱크 초기화',
        state: '현재 {value} 이동됨',
        none: '아직 옮기지 않았어요',
        applied: '{value}만큼 옮겼어요',
        resetDone: '싱크를 처음 상태로 돌렸어요',
        presetDown: '0.5초 앞으로',
        presetUp: '0.5초 뒤로',
      },
      lockedCues: '무료는 앞 30큐까지 저장해요. 지금 {n}큐입니다.',
      unlockCta: 'Pro로 전체 받기',
      emptyTitle: '자막을 찾지 못했어요',
      emptyBody: '타임코드가 있는 SRT·VTT인지 확인하거나, 대본(TXT)을 올려 시간을 자동으로 붙여 보세요.',
    },
    downloads: {
      title: '내려받기',
      lead: '원하는 형식을 고르면 바로 저장돼요. 파일 이름에는 오늘 날짜가 들어갑니다.',
      srt: 'SRT',
      vtt: 'VTT',
      txt: 'TXT 대본',
      download: '자막 받기',
      freePart: '앞 30큐만 받기',
      freeNote: '무료는 앞 {n}큐까지 저장합니다.',
      note: 'SRT는 대부분의 편집 프로그램과 유튜브에, VTT는 웹 플레이어에 맞아요. TXT는 타임코드 없는 대본입니다.',
      toast: '{name} 저장을 시작했어요',
      downloadAll: '전체 자막 받기',
      downloadFree: '앞 30큐 받기',
    },
    limits: {
      cuesLocked: '무료는 앞 30큐까지예요. 지금 {n}큐가 더 있습니다. Pro는 전체 자막을 저장합니다.',
      convertLocked: '30큐를 넘는 파일의 전체 변환은 Pro예요. 지금 {n}큐가 더 있습니다.',
    },
    toast: {
      demoReset: '예시를 지웠어요',
      shift: '싱크를 옮겼어요',
      badTime: '이동량을 숫자로 입력해 주세요',
      downloaded: '{name} 저장을 시작했어요',
    },
    fileChip: {
      cues: '{n}큐',
      generated: 'TXT → 시간 자동',
      encoding: '인코딩 {name}',
    },
    progressNote: '큰 자막이라 조금 걸립니다',
  },

  en: {
    title: 'SubFix — fix overlapping, out-of-sync SRT and VTT subtitles',
    desc:
      'Drop an SRT or VTT file and SubFix repairs overlapping timecodes, reversed times and awkward line breaks in one second. Shift sync, then convert between SRT, VTT and TXT. No login, everything runs in your browser.',
    kicker: 'Files stay in your browser · zero uploads',
    h1: 'Overlapping, out-of-sync subtitles, cleaned in one second',
    lead:
      'Drop an SRT or VTT file. SubFix repairs overlapping timecodes, reversed times and awkward line breaks automatically, shifts the whole file for sync and converts to SRT, VTT or TXT in one click.',
    heroCtaDemo: 'Try a sample subtitle',
    heroCtaUpload: 'Fix my subtitles',
    heroNote: 'Free · no card · first 30 cues repaired and saved',
    values: [
      ['🧩', 'Overlaps and reversals', 'Cues that collide or run backwards are put right'],
      ['⏱', 'Sync shifting', 'Move the whole file by +500ms at once'],
      ['🔁', 'SRT · VTT · TXT', 'Turn a script into subtitles and back'],
    ],
    panel: {
      title: 'Subtitle check',
      badge: 'done in 1s',
      files: ['sample-talk.srt'],
      cols: ['#', 'Timecode', 'Subtitle'],
      rows: [
        ['1', '00:00:01,000', 'Hello. Today I will show…'],
        ['2', '00:00:04,800', 'Overlap pushed to 4.8s'],
        ['3', '00:00:08,500', 'Reversed time repaired'],
      ],
      foot: 'Problems fixed',
      footValue: '2 overlaps · 1 reversal',
    },
    rail: ['Add subtitle', 'Check', 'Download'],
    steps: [
      'Export SRT or VTT from your editor. A TXT script works too — SubFix adds timings for you.',
      'Drop it in. Overlaps, reversed times, long lines and empty cues are found and repaired without touching the original.',
      'If the sync is off, shift it by +500ms and download as SRT, VTT or TXT.',
    ],
    faq: [
      ['Do you upload my subtitles?', 'No. The SRT or VTT file is read and repaired in this browser only. The single request we send is the optional license check — never your subtitles.'],
      ['Which files work?', 'SRT (.srt), VTT (.vtt) and a plain script (.txt) without timecodes. For TXT, timings are generated from the character count.'],
      ['How are overlaps repaired?', 'The later cue is pushed to start after the previous one ends, keeping its duration. A reversed time (end ≤ start) is extended to the minimum length.'],
      ['Can I change the line length?', 'Yes. The default is 18 Korean characters or 42 Latin characters per line. A cue that needs more than two lines is split into several cues with proportional timing.'],
      ['Why 30 cues on the free plan?', 'Free repairs and saves the first 30 cues. Saving and converting longer files is Pro ($9 lifetime).'],
      ['Does it change my original file?', 'No. Your file is untouched; the repaired result is downloaded as a new file under a new name.'],
    ],
    upload: {
      title: 'Add a subtitle file',
      hint: 'SRT · VTT · TXT',
      drop: 'Drop the subtitle file here',
      or: 'or click to choose',
      hintLine: 'Exported from Premiere, Final Cut or YouTube Studio',
      folderHint: 'One file at a time',
      reading: 'Reading…',
      progress: '{i}/{n} reading — {name}',
      progressDone: 'Read {n} files',
      empty: {
        title: 'No subtitle yet',
        body: 'No file at hand? Try the sample — you will see the result in one second.',
      },
      errors: {
        unsupported: 'Only SRT, VTT and TXT are supported. Check that the file came from your subtitle editor.',
        empty: 'The file is empty. Choose a file that contains subtitles.',
        noCues: 'No cues were found. Check for lines shaped like “00:00:01,000 --> 00:00:03,000”.',
        broken: 'The timecodes could not be read. Re-export the file from the original and try again.',
        size: 'That file is too large. Use a subtitle file under 10MB.',
        generic: 'Could not read the file. Try exporting it in another format.',
      },
    },
    demo: {
      bannerTitle: 'Checking the sample subtitle',
      bannerBody: 'It contains 2 overlaps, 1 reversal, 1 negative time, 1 duplicate, 1 empty cue and 6 long lines.',
      reset: 'Clear and use my file',
      loaded: 'Sample subtitle loaded',
    },
    result: {
      title: 'Repaired result',
      hint: 'The original stays as it is — only the result is saved',
      kpi: {
        total: 'Cues',
        fixed: 'Problems fixed',
        remaining: 'Remaining',
        span: 'Length',
      },
      kpiNote: 'Max {maxChars} characters per line · {maxLines} lines per cue',
      issuesTitle: 'What was found',
      issuesLead: 'These were repaired automatically. If nothing remains, download as it is.',
      noIssues: 'No overlaps, reversals, long lines or empty cues were found. The file is already clean.',
      issueNames: {
        negative: 'Negative time',
        reversed: 'Reversed time',
        overlap: 'Overlapping time',
        short: 'Too short',
        long: 'Long line',
        empty: 'Empty cue',
        duplicate: 'Duplicate cue',
        spacing: 'Spacing',
        untimed: 'No timecodes',
        split: 'Cue split',
      },
      table: {
        num: '#',
        time: 'Timecode',
        text: 'Subtitle',
        status: 'Status',
      },
      changed: 'Repaired',
      unchanged: 'Kept',
      previewTitle: 'Repaired preview',
      previewLead: 'The first {n} cues are shown. The downloaded file contains every cue.',
      moreCues: '{n} more cues',
      options: {
        title: 'Repair rules',
        maxChars: 'Max characters per line',
        maxCharsHint: '18 Korean or 42 Latin characters reads well',
        maxLines: 'Max lines per cue',
        apply: 'Repair again',
        changed: 'Repaired again with the new rules',
      },
      shift: {
        title: 'Shift sync',
        lead: 'Move the whole file or a cue range in milliseconds. Negative values pull it earlier.',
        ms: 'Shift (ms)',
        from: 'From cue',
        to: 'To cue',
        apply: 'Apply',
        reset: 'Reset sync',
        state: 'Current shift {value}',
        none: 'Not shifted yet',
        applied: 'Shifted by {value}',
        resetDone: 'Sync is back to the original',
        presetDown: '0.5s earlier',
        presetUp: '0.5s later',
      },
      lockedCues: 'The free plan saves the first 30 cues. This file has {n} cues.',
      unlockCta: 'Get the whole file with Pro',
      emptyTitle: 'No subtitles found',
      emptyBody: 'Check that the SRT or VTT has timecodes, or upload a TXT script and let SubFix add timings.',
    },
    downloads: {
      title: 'Download',
      lead: 'Pick a format and it saves right away. The file name carries today’s date.',
      srt: 'SRT',
      vtt: 'VTT',
      txt: 'TXT script',
      download: 'Download',
      freePart: 'Download first 30 cues',
      freeNote: 'Free saves the first {n} cues.',
      note: 'SRT suits most editors and YouTube; VTT suits web players. TXT is the script without timecodes.',
      toast: 'Saving {name}',
      downloadAll: 'Download whole file',
      downloadFree: 'Download first 30 cues',
    },
    limits: {
      cuesLocked: 'Free covers the first 30 cues. {n} more are waiting. Pro saves the whole file.',
      convertLocked: 'Converting more than 30 cues is Pro. {n} more are waiting.',
    },
    toast: {
      demoReset: 'Sample cleared',
      shift: 'Sync shifted',
      badTime: 'Enter a number of milliseconds',
      downloaded: 'Saving {name}',
    },
    fileChip: {
      cues: '{n} cues',
      generated: 'TXT → timings added',
      encoding: 'encoding {name}',
    },
    progressNote: 'Large subtitle — this takes a moment',
  },
};

export const PRO = {
  ko: {
    title: 'SubFix Pro — 30큐 제한 없이, 전체 자막 한 번에',
    desc:
      '30큐를 넘는 자막도 전체를 보정하고 SRT·VTT·TXT로 변환하세요. 한 번 결제로 평생 사용합니다.',
    freeName: '무료',
    proName: 'Pro',
    proPrice: '$9',
    cta: 'Gumroad에서 구매',
    haveKey: '이미 키가 있어요',
    logout: '이 브라우저에서 Pro 해제',
    ctaNote: '결제는 Gumroad가 처리하며 이 사이트는 카드 정보를 받지 않습니다. 키는 구매 메일로 옵니다.',
    freeFeatures: [
      '앞 30큐 자동 보정',
      '겹침·역전·긴 줄·빈 큐 감지',
      'SRT·VTT·TXT 변환 (앞 30큐)',
      '싱크 밀기·당기기',
    ],
    proFeatures: [
      '30큐 제한 없이 전체 보정',
      '긴 자막 전체 변환',
      'SRT·VTT·TXT 무제한 내려받기',
      '평생 사용 · 한 번 결제',
    ],
    compare: {
      title: '무료와 Pro',
      head: ['', '무료', 'Pro'],
      rows: [
        ['자막 파일 수', '무제한', '무제한'],
        ['보정하는 큐', '앞 30큐', '전체'],
        ['SRT·VTT·TXT 변환', '앞 30큐', '전체'],
        ['싱크 밀기·당기기', '가능', '가능'],
        ['가격', '0원', '$9 평생'],
      ],
    },
    activation: {
      title: '구매 후 3단계',
      steps: [
        '결제 완료 화면에서 라이선스 키를 복사하세요. 메일로도 같은 키가 옵니다.',
        'SubFix의 Pro 버튼을 눌러 키를 붙여넣고 활성화하세요.',
        '이 브라우저에서 평생 쓸 수 있어요. 브라우저를 바꾸면 키를 다시 입력하면 됩니다.',
      ],
      note: '환불·차지백된 구매는 라이선스 확인에서 자동으로 거절됩니다.',
    },
    faq: [
      ['구독인가요?', '아니요. $9를 한 번 내면 평생 씁니다. 갱신 결제가 없어요.'],
      ['키를 잃어버리면?', '구매한 Gumroad 계정의 라이브러리에서 다시 확인할 수 있어요. 같은 키를 다시 입력하면 됩니다.'],
      ['환불되나요?', 'Gumroad의 환불 정책을 따릅니다. 환불된 구매는 라이선스가 자동으로 비활성화돼요.'],
      ['카드 정보를 저장하나요?', '아니요. 결제는 Gumroad가 처리하고, 이 사이트는 카드 정보를 받지도 저장하지도 않습니다.'],
    ],
    band: {
      title: 'Pro는 30큐 제한을 없앱니다',
      body: '무료는 앞 30큐까지. Pro는 30큐를 넘는 자막도 전체를 고치고 SRT·VTT·TXT로 한 번에 바꿉니다.',
      bullets: ['30큐 제한 없이 전체 보정', '긴 자막 전체 변환', 'SRT·VTT·TXT 무제한', '평생 사용 · 한 번 결제'],
      price: '$9',
      priceNote: '한 번 결제, 평생',
      cta: 'Pro 자세히 보기',
    },
  },
  en: {
    title: 'SubFix Pro — every cue, every format',
    desc:
      'Repair subtitles longer than 30 cues and convert the whole file between SRT, VTT and TXT. One payment, yours for life.',
    freeName: 'Free',
    proName: 'Pro',
    proPrice: '$9',
    cta: 'Buy on Gumroad',
    haveKey: 'I already have a key',
    logout: 'Turn off Pro on this browser',
    ctaNote: 'Gumroad handles payment; this site never sees card details. Your key arrives by email.',
    freeFeatures: [
      'First 30 cues repaired',
      'Overlap, reversal, long-line and empty-cue detection',
      'SRT/VTT/TXT conversion (first 30 cues)',
      'Sync shifting',
    ],
    proFeatures: [
      'Repair every cue, no 30-cue limit',
      'Convert long files whole',
      'Unlimited SRT/VTT/TXT downloads',
      'Lifetime use, one payment',
    ],
    compare: {
      title: 'Free vs Pro',
      head: ['', 'Free', 'Pro'],
      rows: [
        ['Subtitle files', 'Unlimited', 'Unlimited'],
        ['Cues repaired', 'First 30', 'All'],
        ['SRT/VTT/TXT conversion', 'First 30', 'All'],
        ['Sync shifting', 'Yes', 'Yes'],
        ['Price', '$0', '$9 lifetime'],
      ],
    },
    activation: {
      title: 'Three steps after purchase',
      steps: [
        'Copy the license key on the checkout page. The same key arrives by email.',
        'Press Pro in SubFix, paste the key and activate.',
        'It works in this browser for life. On another browser, enter the same key again.',
      ],
      note: 'Refunded or charged-back purchases are rejected by the license check.',
    },
    faq: [
      ['Is this a subscription?', 'No. Pay $9 once and use it for life. There is no renewal.'],
      ['I lost my key — now what?', 'Find it again in your Gumroad library under the purchasing account, then enter it here.'],
      ['Can I get a refund?', 'Gumroad’s refund policy applies. Refunded purchases are deactivated automatically.'],
      ['Do you store my card details?', 'No. Gumroad handles payment; this site neither receives nor stores card data.'],
    ],
    band: {
      title: 'Pro removes the 30-cue limit',
      body: 'Free covers the first 30 cues. Pro repairs every cue of a long file and converts it to SRT, VTT or TXT in one go.',
      bullets: ['Every cue repaired', 'Long files converted whole', 'Unlimited SRT/VTT/TXT', 'Lifetime, one payment'],
      price: '$9',
      priceNote: 'one-time, lifetime',
      cta: 'See Pro',
    },
  },
};

export const GUIDES = [
  {
    slug: 'subtitle-sync',
    ko: {
      title: '자막 싱크 밀림 고치는 법 — SubFix',
      desc: '자막이 화면보다 빠르거나 늦을 때 ms 단위로 싱크를 맞추는 방법과, 밀림의 흔한 원인을 정리했습니다.',
      h1: '자막 싱크가 밀릴 때 고치는 법',
      body: `
<p class="lead">자막이 목소리보다 0.5초 늦게 나오는 일은 흔합니다. 원인은 대개 하나고, 해결은 전체 자막을 같은 값만큼 옮기는 것입니다.</p>
<h2>1. 먼저 어느 쪽으로 밀렸는지 확인하세요</h2>
<p>목소리가 나온 뒤 자막이 늦게 뜨면 자막이 뒤로 밀린 것이고, 자막이 먼저 뜨면 앞으로 당겨야 합니다. 같은 장면에서 3~4개 큐를 보고 방향을 정하세요. 한 큐만 어긋나면 그 큐만, 전체가 어긋나면 전체를 옮깁니다.</p>
<h2>2. 필요한 값은 한 번만 재면 됩니다</h2>
<p>첫 큐가 나와야 할 시각과 실제 시각의 차이를 재세요. 0.4초 늦으면 전체를 -400ms, 0.7초 빠르면 +700ms 옮기면 됩니다. SubFix의 “싱크 밀기”에 값을 넣고 적용하면 모든 큐가 같은 값만큼 움직여요.</p>
<h2>3. 밀림의 흔한 원인</h2>
<ul>
<li>영상과 자막의 프레임레이트가 다름 (23.976 ↔ 25fps): 파일 앞부분은 맞는데 뒤로 갈수록 벌어집니다. 이때는 일정 값 이동이 아니라 배속 보정이 필요해요.</li>
<li>광고·인트로를 잘라낸 뒤 자막을 그대로 씀: 잘라낸 길이만큼 당기면 맞습니다.</li>
<li>다른 언어 자막을 합칠 때 시작점이 다름: 언어별로 따로 옮깁니다.</li>
</ul>
<h2>4. 옮긴 뒤에는 겹침을 확인하세요</h2>
<p>앞으로 당기면 앞 큐와 겹칠 수 있습니다. SubFix는 이동 후 0초 아래로 내려가지 않게 막고, 겹치는 시간은 앞 큐가 끝난 뒤로 밀어 줍니다.</p>
<div class="cta-box"><p><strong>내 자막으로 바로 확인해 보세요</strong> — 파일은 브라우저에서만 처리되고 서버로 전송되지 않습니다.</p><a class="btn btn-primary" href="/">SubFix 열기</a></div>`,
    },
    en: {
      title: 'How to fix subtitle sync — SubFix',
      desc: 'How to shift subtitles by milliseconds when they run early or late, and the usual causes of drift.',
      h1: 'How to fix subtitle sync',
      body: `
<p class="lead">Subtitles arriving half a second after the voice is common. The cause is usually one thing, and the fix is to move every cue by the same amount.</p>
<h2>1. Work out which way it is off</h2>
<p>If the subtitle appears after the voice, it is late; if it appears before, it is early. Watch three or four cues in one scene before deciding. One bad cue is fixed on its own; a whole file is shifted together.</p>
<h2>2. Measure the offset once</h2>
<p>Compare when the first cue should appear with when it does. 0.4s late means -400ms; 0.7s early means +700ms. SubFix’s sync shift moves every cue by the same value.</p>
<h2>3. The usual causes</h2>
<ul>
<li>Frame-rate mismatch (23.976 ↔ 25fps): the start matches but the gap grows. That needs a rate change, not a fixed shift.</li>
<li>An intro or advert was cut: pull the subtitles back by the cut length.</li>
<li>Merging subtitles in another language: shift each language separately.</li>
</ul>
<h2>4. Check for overlaps after shifting</h2>
<p>Pulling subtitles earlier can collide with the previous cue. SubFix never lets a cue go below zero and pushes an overlapping cue to start after the previous one ends.</p>
<div class="cta-box"><p><strong>Try it with your own file</strong> — processed in your browser, never uploaded.</p><a class="btn btn-primary" href="/en">Open SubFix</a></div>`,
    },
  },
  {
    slug: 'srt-vtt',
    ko: {
      title: 'SRT와 VTT 차이, 변환할 때 주의할 점 — SubFix',
      desc: 'SRT와 VTT의 형식 차이, 밀리초 표기와 헤더, 변환할 때 깨지는 부분을 정리했습니다.',
      h1: 'SRT와 VTT, 무엇이 다르고 어떻게 바꾸나',
      body: `
<p class="lead">SRT는 가장 널리 쓰이는 자막 형식이고, VTT는 웹 플레이어의 표준입니다. 둘은 거의 같지만, 그 “거의”에서 깨지는 경우가 많습니다.</p>
<h2>1. 표기 차이</h2>
<p>SRT는 <code>00:00:01,000</code>처럼 쉼표를, VTT는 <code>00:00:01.000</code>처럼 마침표를 씁니다. VTT 파일은 첫 줄에 <code>WEBVTT</code>가 있어야 하고, 큐에 이름이나 위치 설정을 붙일 수 있어요.</p>
<h2>2. 변환할 때 자주 깨지는 것</h2>
<ul>
<li>쉼표와 마침표를 바꾸지 않아 플레이어가 자막을 못 읽음</li>
<li>VTT의 <code>WEBVTT</code> 헤더가 빠짐</li>
<li>큐 번호가 중간에 빠지거나 겹침</li>
<li>빈 큐가 그대로 남아 플레이어가 멈춤</li>
</ul>
<p>SubFix는 변환과 동시에 번호를 다시 매기고, 빈 큐를 지우고, 겹침을 정리합니다.</p>
<h2>3. 어떤 형식을 고를까</h2>
<p>편집 프로그램과 유튜브 업로드는 SRT가 안전합니다. HTML5 플레이어, 웹 강의, 스트리밍 사이트는 VTT를 씁니다. 대본만 필요하면 TXT로 받아 검수·번역에 쓰세요.</p>
<h2>4. TXT 대본을 자막으로</h2>
<p>타임코드가 없는 대본은 글자 수에 맞춰 읽기 속도로 시간을 붙입니다. 자동 생성된 시간은 초안이니, 영상에 맞춰 싱크만 조금 옮기면 바로 쓸 수 있어요.</p>
<div class="cta-box"><p><strong>SRT·VTT·TXT를 한 번에 바꿔 보세요</strong> — 파일은 브라우저에서만 처리됩니다.</p><a class="btn btn-primary" href="/">SubFix 열기</a></div>`,
    },
    en: {
      title: 'SRT vs VTT: differences and conversion pitfalls — SubFix',
      desc: 'How SRT and VTT differ, the millisecond notation and headers, and what breaks when converting.',
      h1: 'SRT vs VTT: what differs and how to convert',
      body: `
<p class="lead">SRT is the most widely used subtitle format; VTT is the web player standard. They look almost identical — and that “almost” is where files break.</p>
<h2>1. Notation</h2>
<p>SRT uses a comma (<code>00:00:01,000</code>); VTT uses a dot (<code>00:00:01.000</code>). A VTT file must start with <code>WEBVTT</code>, and cues can carry an identifier or position settings.</p>
<h2>2. What usually breaks</h2>
<ul>
<li>Commas and dots are not swapped, so the player cannot read the file</li>
<li>The <code>WEBVTT</code> header is missing</li>
<li>Cue numbers are missing or duplicated</li>
<li>Empty cues remain and the player stalls</li>
</ul>
<p>SubFix renumbers cues, removes empty ones and clears overlaps while converting.</p>
<h2>3. Which format to choose</h2>
<p>SRT is safest for editors and YouTube uploads. HTML5 players, web courses and streaming sites use VTT. If you only need the script, download TXT for review or translation.</p>
<h2>4. A TXT script into subtitles</h2>
<p>A script without timecodes gets timings from its character count at reading speed. Those timings are a first draft — nudge the sync to the video and it is ready.</p>
<div class="cta-box"><p><strong>Convert SRT, VTT and TXT in one go</strong> — processed in your browser.</p><a class="btn btn-primary" href="/en">Open SubFix</a></div>`,
    },
  },
];
