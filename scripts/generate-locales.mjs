import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, '..', 'src', 'i18n', 'locales');

const en = {
  languageGate: {
    title: 'Choose your language',
    body: 'Select the language for Cripto Machine. You can change it later from settings.',
    continue: 'Continue',
  },
  app: {
    brand: 'Cripto Machine',
    loading: {
      session: 'Loading session…',
      farm: 'Loading your farm…',
      default: 'Starting mining…',
    },
    error: {
      title: 'Could not load your account',
      reload: 'Back to login',
    },
    footer: 'Cripto Machine · Transactions validated on server',
  },
  gates: {
    deviceMode: {
      step: 'Step 1',
      title: 'How will you play?',
      body: 'Choose your device type to adapt the interface. You can change it later on the login screen.',
      continue: 'Continue',
      tablet: { label: 'Tablet', hint: 'Large screen, full interface', hintShort: 'Current interface' },
      smartphone: { label: 'Smartphone', hint: 'Compact UI, bottom navigation', hintShort: 'Compact UI' },
      toggleLabel: 'Device type',
    },
    performance: {
      label: 'Graphics performance',
      normal: { label: 'Normal', hint: 'Full effects' },
      low: { label: 'Low', hint: 'Smoother on weaker phones' },
    },
    pwa: {
      step: 'Step 2 — Installation',
      desktopTitle: 'Mobile only',
      desktopBody: 'Cripto Machine is designed for phone or tablet. Open this address on your device and install it following the Android or iPhone guide.',
      installTitle: 'Install the game',
      installBody: 'Cripto Machine works like an app on your phone. Install it once; then open it from the home screen icon in fullscreen and landscape.',
      installNative: 'Install shortcut',
      installIos: 'Add shortcut (Safari)',
      installing: 'Installing…',
      installSubNative: 'Tap to add the icon to your home screen',
      installSubIos: 'Follow the Safari steps below',
      installSubAndroid: 'Menu ⋮ → Install app',
      androidTitle: 'Android — Chrome',
      iosTitle: 'iPhone / iPad — Safari',
      iosSafariWarning: 'On iPhone, installation only works with Safari. If you use Chrome, copy the link and open it in Safari.',
      otherHint: 'Use Chrome on Android or Safari on iPhone. Look for install or add to home screen in the browser menu.',
      androidSteps: {
        s1: 'Open Chrome and go to the game URL.',
        s2: 'Tap the ⋮ menu (top right) and choose Install app or Add to home screen.',
        s3: 'Confirm the name Cripto Machine and tap Install.',
        s4: 'Open the game from the home screen icon, not Chrome. Rotate your phone to landscape.',
      },
      iosSteps: {
        s1: 'Open Safari and visit the game URL.',
        s2: 'Tap the Share button (square with arrow up, at the bottom).',
        s3: 'Scroll and choose Add to Home Screen.',
        s4: 'Tap Add. Open the game from the home icon and set your device to landscape.',
      },
      troubleshootNoInstall: 'Don\'t see "Install"? Refresh the page, clear site data in browser settings, or try incognito and come back.',
      troubleshootWrongName: 'Wrong name when installing: uninstall the old app, clear site data, and reinstall from the official link.',
      appDetected: 'App detected. If you don\'t enter the game, close the browser and open from the home icon.',
      rotateTitle: 'Rotate your device',
      rotateBody: 'The game only works in landscape. Put your phone in landscape mode.',
    },
    update: {
      checkingTitle: 'Checking for update',
      checkingSubtitle: 'Checking if there is a new version of the game…',
      downloadingTitle: 'Downloading update',
      downloadingSubtitle: 'Preparing the latest changes…',
      completeTitle: 'Update complete',
      completeSubtitle: 'The new version is ready. Restart the app to apply it.',
      bootTitle: 'Cripto Machine',
      bootSubtitle: 'Starting…',
      restart: 'Restart app',
    },
  },
  auth: {
    login: {
      secureBadge: 'Secure access',
      heroTagline: 'ASIC farm, real-time economy and cloud progress.',
      heroBullet1: 'Buy, evolve and fuse machines',
      heroBullet2: 'Energy and repair every 24 h',
      heroBullet3: 'Email or local mode',
      signIn: 'Sign in',
      createAccount: 'Create account',
      tabLogin: 'Sign in',
      tabRegister: 'Register',
      email: 'Email',
      password: 'Password',
      confirm: 'Confirm',
      emailPlaceholder: 'you@email.com',
      passwordPlaceholder: 'Min. {{min}}',
      confirmPlaceholder: 'Repeat',
      submitLogin: 'Sign in',
      submitRegister: 'Create account',
      or: 'or',
      localMode: 'Local mode',
      footnote: 'P2E simulator · Not financial advice',
      firebaseHint: 'Add Firebase in .env.local',
      accessFailed: 'Could not complete sign-in',
    },
    email: {
      emailInUse: 'An account already exists with that email. Sign in or use another email.',
      invalidEmail: 'The email address is not valid.',
      weakPassword: 'Password must be at least {{min}} characters.',
      wrongCredentials: 'Incorrect email or password.',
      wrongPassword: 'Incorrect password.',
      tooManyRequests: 'Too many attempts. Wait a moment and try again.',
      operationNotAllowed: 'Email/password is not enabled in Firebase Authentication → Sign-in method.',
      networkFailed: 'No connection. Check your internet.',
      generic: 'Could not complete sign-in with email and password.',
      invalidEmailInput: 'Enter a valid email.',
      passwordMin: 'Password must be at least {{min}} characters.',
      passwordsMismatch: 'Passwords do not match.',
    },
    google: {
      popupClosed: 'You closed the Google window. Try again.',
      popupBlocked: 'The browser blocked the popup. Redirect will be used.',
      cancelledPopup: 'A sign-in is already in progress. Wait a moment.',
      networkFailed: 'No connection. Check your internet and try again.',
      unauthorizedDomain: 'Unauthorized domain. In Firebase → Authentication → Authorized domains, add your URL (localhost, .web.app, .firebaseapp.com).',
      operationNotAllowed: 'Google is not enabled. In Firebase Console → Authentication → Sign-in method, enable Google.',
      accountExists: 'An account already exists with that email using another sign-in method.',
      permissionDenied: 'Insufficient permissions. Sign in again or contact the Firebase project administrator.',
      insufficientPermissions: 'Insufficient permissions. Check authorized domains and that Firestore is active in your Firebase project.',
      generic: 'Could not sign in with Google.',
    },
    context: {
      localPlayerName: 'Local player',
      loadProfileFailed: 'Could not load profile',
      firebaseConfig: 'Configure Firebase in .env.local (see .env.example).',
      authConnectFailed: 'Could not connect to Firebase Auth.',
      firebaseNotConfigured: 'Firebase is not configured. Check .env.local',
      sessionExpired: 'Your session expired. Sign out and sign in again with your email.',
    },
  },
  nav: {
    tabs: {
      farm: 'Farm',
      shop: 'Shop',
      fusion: 'Fusion',
      marketplace: 'Marketplace',
      market: 'Market',
      bank: 'Bank',
    },
    mainAria: 'Main navigation',
    profileMenu: 'Profile menu',
  },
  dashboard: {
    balance: 'Balance',
    coupons: 'Coupons',
    logout: 'Sign out',
    restartGame: 'Restart game',
    totalProduction: 'Total production',
    energyCost: 'Energy cost',
    activeMachines: 'Active machines',
    buyFirstAsic: 'Buy your first ASIC',
    unitPerDay: 'MCM/day',
  },
  farm: {
    emptyTitle: 'Your farm is empty',
    emptyDescription: 'Claim the bonus in the Bank and buy your first ASIC machine in the Shop to start mining MCM.',
    title: 'Mining farm',
    subtitle: 'Tap a card for details. Pay energy every 24 h or machines shut down.',
    claimAll: 'Claim all',
    payEnergy: 'Pay energy',
  },
  machine: {
    status: {
      active: 'Active',
      offline: 'Offline',
      maintenance: 'Maintenance',
      broken: 'Broken',
      dirty: 'Dirty',
    },
    card: {
      production: 'Production',
      energy: 'Energy',
      durability: 'Durability',
      mining: 'MINING',
      firstRewardIn: 'First reward in ~{{hours}} h · Tap card for details',
      prepaidEnergy: 'Prepaid energy · {{days}} days left',
      frozenBlizzard: 'Frozen by blizzard · resume manually',
      noEnergy: 'No energy · pay every 24 h to keep mining',
      resumeMining: 'Resume mining',
      payEnergyButton: 'Pay energy · {{cost}} MCM',
      repair: 'Repair',
      claimRewards: 'Claim rewards',
      payEnergyFirst: 'Pay energy first',
      cooldown: 'On cooldown · ~{{hours}} h',
      payEnergyToTurnOn: 'Pay energy to turn on',
      payEnergyBeforeClaim: 'Pay energy before claiming',
    },
    detail: {
      totalProduced: 'Total produced',
      daysOperating: 'Days in operation',
      netProfitPerDay: 'Net profit / day',
      repairPenalty: 'Repair penalty',
      maxDurability: 'Max durability',
      wearPerClaim: 'Wear per claim',
      daysUntilMaintenance: 'Days until maintenance',
      requiresRepair: 'Requires repair',
      claimsRemaining: '~{{count}} claims ({{count}} days)',
      nextReward: 'Next reward',
      availableNow: 'Available now',
      inHours: 'In ~{{hours}} h',
      prepaidEnergy: 'Prepaid energy',
      prepaidDays: '{{days}} days without paying',
      repairCost: 'Repair cost',
      repairCostValue: '{{cost}} MCM (= 1 day production · every {{days}} days)',
      repairCycle: 'Repair cycle',
      repairCycleRemaining: '~{{days}} days remaining',
      unitId: 'Unit ID',
      currentDurability: 'Current durability',
      evolution: 'Evolution',
      available: 'Available',
      notAvailable: 'Not available',
      activeUnits: 'Active units',
      fragments: 'Fragments',
      forEvolution: 'For evolution',
      evolveButton: 'Evolve → {{target}}',
      sell: 'Sell',
      send: 'Send',
      resumeToSell: 'Resume mining to sell or send',
      close: 'Close',
      days: 'days',
    },
    stats: {
      noEvolutionLine: 'This unit has no evolution line',
      maxEvolution: 'You have reached max evolution ({{line}})',
      mustBeActive: 'Machine must be active to evolve',
      needTwoUnits: 'You need 2 active {{name}} units (you have {{count}})',
      needFragments: 'You need {{required}}× {{fragment}} (you have {{owned}})',
      canFuse: 'You can fuse 2× {{from}} → {{to}}',
      sameTierCount: 'Active units of same tier: {{count}}/2',
    },
  },
  shop: {
    title: 'ASIC Shop',
    subtitle: 'Fuse 2 units + fragments: evolution produces 5% more than the sum of the 2 miners from the previous tier.',
    referralTitle: 'Referral program',
    referralBody: 'Share your link. When a friend makes their first purchase, you receive 2 energy coupons.',
    referralBadge: '+2 coupons',
    copyLink: 'Copy link',
    linkCopied: 'Link copied',
    surpriseBoxesTitle: 'Surprise boxes',
    surpriseBoxesSubtitle: 'Each box matches a series and drops 3 fragments. Advanced evolution fragments are rarer.',
    catalog: {
      andromedaV0: 'Base miner · +5% production evolution',
      nebulaV1: 'AURORA · evolves to SUPERNOVA',
      titanGridV1: 'NODE · industrial Gen 3 network',
      voidRunnerV1: 'SHADE · void speed Gen 4',
      genesisPrimeV1: 'SPARK · absolute elite Gen 5',
    },
    surpriseBox: {
      quantity: 'Quantity',
      quantityAria: 'Box quantity',
      fragmentsTotal: '{{count}} fragments total',
      price: 'Price',
      priceBulk: 'Price ({{qty}}×)',
      perUnit: '{{price}} each',
      openBox: 'Open box',
      openBoxes: 'Open {{count}} boxes',
      shortfall: 'Need {{amount}} MCM',
      fragmentsPerBox: '{{count}} frag./box',
      fragmentsPerBoxLine: '{{count}} fragments per box',
      anyEvolution: 'Any {{series}} evolution',
      dropRates: 'Evo 1 ~{{evo1}}% · Evo 5 ~{{evo5}}%',
      evolveRequirement: '{{count}} fragments of the same type to evolve',
      defaultBoxName: 'Surprise box',
    },
    detail: {
      price: 'Price',
      production: 'Production',
      energy: 'Energy',
      netPerDay: 'Net / day',
      roi: 'ROI',
      repair: 'Repair',
      perDay: '/day',
      roiDays: '~{{days}} days',
      buy: 'Buy · {{price}} MCM',
      insufficientBalance: 'Insufficient balance',
      shortfall: 'Need {{amount}} MCM',
      close: 'Close',
      evolutionLine: 'Evolution line',
      levels: '{{count}} levels',
      fusionHint: 'Fuse 2 active units of the same tier + 10 fragments. Each evolution: +5% production vs sum of 2 from previous tier.',
      inShop: 'In shop',
      net: 'net',
      fusionArrow: '2× → next',
      fusionDown: '↓ fusion',
      mostPopular: 'Most popular',
    },
  },
  fusion: {
    title: 'Machine evolution',
    subtitle: 'Fuse 2 identical units and 10 fragments: +5% production vs sum of 2 from previous tier.',
    gen: 'Gen {{n}}',
    machinesCount: '{{owned}}/2 machines',
    fragmentsCount: '{{owned}}/{{required}} frag.',
    requiresFragments: 'Requires {{count}}× {{fragment}}',
    needTwoActive: 'Need 2 active units',
    missingFragments: 'Missing {{count}} fragments',
    evolve: 'Evolve',
    productionArrow: '{{from}} → {{to}} MCM/d · ⚡ {{energy}} MCM/d',
  },
  marketplace: {
    title: 'Marketplace',
    subtitle: 'Buy equipment from other miners or manage your listings. Same format as shop: price, profitability and status on the card.',
    comingSoonTitle: 'Marketplace',
    comingSoonDescription: 'Player-to-player buying and selling will be available soon. For now you can use local mode to try the market.',
    myListings: 'My listings',
    myListingsSubtitle: '{{count}} equipment listed. Cancel to return it to your farm.',
    myListingsSubtitle_one: '{{count}} equipment listed. Cancel to return it to your farm.',
    onSale: 'For sale',
    onSaleEmpty: 'List a machine from your farm or wait for new listings.',
    onSaleCount: '{{count}} listings from other players.',
    onSaleCount_one: '{{count}} listing from other players.',
    noOtherListings: 'No other listings',
    noOtherListingsDescription: 'Claim the bonus, buy in the Shop or list equipment from the Farm.',
    cancelAndRecover: 'Cancel and recover',
    buy: 'Buy · {{price}} MCM',
    insufficientBalance: 'Insufficient balance',
  },
  bank: {
    title: 'MCM Bank',
    subtitle: 'Manage your wallet, energy coupons and bonuses.',
    availableBalance: 'Available balance',
    accountTitle: 'Your account',
    email: 'Email',
    playerId: 'Player ID',
    status: 'Status',
    statusActive: '● Active',
    energyCoupons: 'Energy coupons',
    estimatedSavings: 'Estimated savings',
    savingsTrend: 'When paying energy',
    devRechargeLabel: 'Dev · Simulated top-up',
    devRechargeTitle: 'Add MCM',
    devRechargeBody: 'Simulate a wallet top-up. Enter the amount or use a quick preset.',
    rechargePlaceholder: 'Top-up amount (MCM)',
    recharge: 'Top up',
    invalidRechargeAmount: 'Enter a valid top-up amount',
  },
  withdraw: {
    devLabel: 'Dev · Simulated withdrawal',
    title: 'Withdraw MCM',
    body: 'Minimum {{min}} MCM (${{min}} USD). {{fee}}% fee per withdrawal. Processed after {{delay}}.',
    amountPlaceholder: 'Amount (min. {{min}} MCM)',
    withdraw: 'Withdraw',
    invalidAmount: 'Enter a valid amount',
    minWithdraw: 'Minimum withdrawal: {{min}} MCM (${{min}} USD)',
    insufficientBalance: 'Insufficient balance',
    preview: 'You will receive {{net}} MCM · fee {{fee}} MCM · total deducted {{gross}} MCM',
    historyTitle: 'Withdrawal history',
    historyEmpty: 'No withdrawals recorded yet',
    statusCompleted: 'Processed',
    statusProcessing: 'Processing…',
    statusPendingHours: 'Pending · ~{{hours}} h',
    statusPendingMins: 'Pending · ~{{mins}} min',
    feeBalance: 'Fee {{fee}} · Balance: {{balance}} MCM',
    net: 'net',
    devDelay: '15 s (dev mode)',
  },
  deposit: {
    crypto: {
      realRecharge: 'Real top-up',
      title: 'Deposit with crypto',
      sandboxWarning: 'Sandbox mode — test payments, no real money. Use the NOWPayments Sandbox faucet.',
      body: 'Buy MCM with USDT (BSC / TRC20) or Bitcoin. 1 MCM = 1 USD.',
      amountPlaceholder: 'USD amount ({{min}}–{{max}})',
      createDeposit: 'Create deposit',
      amountRange: 'Amount between ${{min}} and ${{max}} USD',
      created: 'Deposit created — send the crypto payment',
      credited: 'MCM credited!',
      pending: 'Payment still pending confirmation',
      pendingPayments: 'Pending payments',
      recentHistory: 'Recent history',
      verifyPayment: 'Verify payment',
      sendExact: 'Send exactly the indicated amount via {{asset}} ({{network}}). MCM is credited automatically when NOWPayments confirms payment (1 MCM = 1 USD).',
      creditedWallet: '+{{amount}} MCM credited to your wallet.',
      amountToSend: 'Amount to send ({{currency}})',
      payAddress: 'Payment address',
      payQrAlt: 'Payment address QR',
      expiresIn: 'expires in {{time}}',
      expired: 'Expired',
      creditedStatus: 'Credited',
      copy: 'Copy',
      copied: 'Copied to clipboard',
      assets: {
        usdtBsc: { hint: 'Binance Smart Chain' },
        usdtTrc20: { hint: 'Tron network' },
        btc: { hint: 'Native network' },
      },
      status: {
        waiting: 'Waiting for payment',
        confirming: 'Confirming on network',
        confirmed: 'Confirmed',
        sending: 'Processing',
        partially_paid: 'Partially paid',
        finished: 'Completed',
        failed: 'Failed',
        refunded: 'Refunded',
        expired: 'Expired',
      },
    },
  },
  onboarding: {
    profile: {
      welcome: 'Welcome',
      title: 'Complete your profile',
      body: 'Before playing, we need some basic info. Only you will see it in your account.',
      nickname: 'Nickname',
      nicknamePlaceholder: 'miner_42',
      nicknameHint: '3–16 characters, no spaces',
      birthdate: 'Date of birth',
      nationality: 'Nationality',
      selectNationality: 'Select…',
      continue: 'Continue to game',
      sessionExpired: 'Your session expired. Sign out and sign in again with your email.',
      saveFailed: 'Could not save profile',
      saveError: 'Error saving',
      errors: {
        nicknameRequired: 'Nickname is required',
        nicknameFormat: '3–16 characters: letters, numbers or _',
        invalidDate: 'Invalid date',
        futureDate: 'Date cannot be in the future',
        minAge: 'You must be at least {{age}} years old',
        invalidBirthdate: 'Invalid date of birth',
        nationalityRequired: 'Select your nationality',
        invalidNationality: 'Invalid nationality',
      },
    },
    tutorial: {
      skip: 'Skip',
      back: 'Back',
      next: 'Next',
      startPlaying: 'Start playing!',
      progress: 'Tutorial · {{current}}/{{total}}',
      greeting: 'Hello, {{name}}! ',
      firstVisit: 'First visit · {{area}}',
      understood: 'Got it',
      steps: {
        bank: { title: 'Bank — your capital', body: 'In the Bank, top up MCM with crypto (USDT or Bitcoin) to buy your first machine.', tab: 'Bank' },
        shop: { title: 'Shop — buy ASIC', body: 'In the Shop, choose a miner (e.g. AntMiner-Alpha). Each machine produces MCM per day and consumes energy.', tab: 'Shop' },
        farm: { title: 'Farm — active mining', body: 'In the Farm you see your machines. Every 24 h claim rewards, pay energy with coupons or MCM and repair when durability drops.', tab: 'Farm' },
        fusion: { title: 'Fusion — evolve', body: 'With two identical machines of the same level, go to Fusion to combine them and increase tier with more production.', tab: 'Fusion' },
        marketplace: { title: 'Marketplace and more', body: 'In Marketplace you can sell machines to other players. At the top you see balance, coupons and accumulated rewards.', tab: 'Marketplace' },
      },
      areas: {
        bank: { title: 'Bank — your capital', body: 'Top up MCM with crypto (USDT BSC, TRC20 or Bitcoin) to buy miners and pay energy.' },
        shop: { title: 'Shop — buy ASIC', body: 'Choose a miner (e.g. AntMiner-Alpha). Each machine produces MCM per day and consumes energy.' },
        farm: { title: 'Farm — active mining', body: 'Here you see your machines. Every 24 h claim rewards, pay energy with coupons or MCM and repair when durability drops.' },
        fusion: { title: 'Fusion — evolve', body: 'With two identical machines of the same level, combine them to increase tier and production.' },
        marketplace: { title: 'Marketplace', body: 'Sell machines to other players or buy listed equipment. Balance, coupons and rewards are at the top.' },
      },
    },
  },
  disasters: {
    blizzard: { name: 'Blizzard', effect: 'Mining paused · energy ×2 · resume manually' },
    storm: { name: 'Electric storm', effect: 'Production −50%' },
    sandstorm: { name: 'Sandstorm', effect: 'On activate: durability at 20% · repair every 3 h' },
    tornado: { name: 'Tornado', effect: '−30% durability on all equipment' },
  },
  audio: {
    title: 'Audio',
    menuAria: 'Sound menu',
    settingsAria: 'Audio settings',
    masterVolume: 'Master volume',
    unmute: 'Unmute',
    mute: 'Mute',
    channels: {
      background: 'Background music',
      game: 'Game music',
      alerts: 'Alert sounds',
    },
  },
  ui: {
    common: {
      close: 'Close',
      cancel: 'Cancel',
      copy: 'Copy',
      continue: 'Continue',
      loading: 'Loading…',
      error: 'Error',
      success: 'Success',
      save: 'Save',
      confirm: 'Confirm',
      back: 'Back',
      next: 'Next',
      skip: 'Skip',
      yes: 'Yes',
      no: 'No',
      ok: 'OK',
      mcm: 'MCM',
      usd: 'USD',
      days: 'days',
      hours: 'hours',
      minutes: 'min',
    },
    aria: {
      close: 'Close',
      closeModal: 'Close modal',
      profileMenu: 'Profile menu',
      mainNav: 'Main navigation',
      soundMenu: 'Sound menu',
      uiScale: 'Interface size',
      decreaseUi: 'Decrease interface',
      increaseUi: 'Increase interface',
      farmGrid: 'Farm grid',
      fewerColumns: 'Fewer columns',
      moreColumns: 'More columns',
      changeGap: 'Change spacing',
    },
    scale: {
      label: 'Interface size',
      decrease: 'Decrease interface',
      increase: 'Increase interface',
    },
  },
  errors: {
    firestore: {
      permissionDenied: 'Could not read your account. Sign out and sign in again with email and password. If it still fails, reload the page or try another browser.',
      unauthenticated: 'Session expired. Sign in again.',
    },
    callable: {
      permissionDenied: 'Insufficient server permissions. Sign in again or deploy the project Cloud Functions.',
      unauthenticated: 'Invalid session. Sign out, sign in again with email and password and try again.',
      resourceExhausted: 'Too many actions in a row. Wait a moment and try again.',
      insufficientPermissions: 'Insufficient permissions. Sign out, sign in again and verify Functions are deployed.',
    },
    server: {
      buySuccess: 'Successfully purchased {{machineType}}',
      repairSuccess: 'ASIC {{asicId}} repaired successfully',
      energyPaid: 'Energy costs paid successfully',
      rewardsClaimed: 'Rewards claimed successfully',
      accountInitialized: 'Account already initialized',
      accountCreated: 'Account created successfully',
      fusionSuccess: 'Evolved 2× {{from}} → {{to}}',
      transferSuccess: 'Equipment sent to {{email}} · fee {{fee}} MCM',
      profileSaved: 'Profile saved',
      tutorialCompleted: 'Tutorial completed',
      listingPublished: 'Listing published on marketplace',
      systemSellSuccess: 'Sold to system for {{price}} MCM',
      listingCancelled: 'Listing cancelled · machine returned to your farm',
      purchaseComplete: 'Purchase complete · machine added to your farm',
      depositCreated: 'Deposit created',
      alreadyCredited: 'Already credited',
      mcmCredited: 'MCM credited',
      paymentPending: 'Payment pending',
      withdrawRequested: 'Withdrawal requested: you will receive {{net}} MCM (fee {{fee}} MCM). Processed in ~{{hours}} h.',
      insufficientBalance: 'Insufficient balance',
      insufficientBalanceRepair: 'Insufficient balance for repair',
      insufficientBalanceEnergy: 'Insufficient balance for energy payment',
      noMachinesEnergy: 'No machines require energy payment',
      needTwoMachines: 'Need 2 active machines of the same type to fuse',
      invalidMachineType: 'Invalid machine type',
      userNotFound: 'User not found',
      farmNotFound: 'Farm not found',
      asicNotFound: 'ASIC not found',
      mustAuthenticate: 'Must be authenticated',
      resumeBeforeSell: 'Resume the machine before selling',
      alreadyListed: 'This machine is already on the marketplace',
      cannotBuyOwn: 'You cannot buy your own listing',
      invalidPrice: 'Enter a valid price',
      invalidRecipient: 'Enter a valid recipient email',
      cannotSendSelf: 'You cannot send equipment to yourself',
      invalidBirthdate: 'Invalid date of birth',
      futureBirthdate: 'Date cannot be in the future',
      minAge: 'You must be at least 13 years old',
      invalidNationality: 'Invalid nationality',
      invalidAsset: 'Invalid asset. Use TRX, USDT TRC20, USDT BSC or BTC.',
      depositNotFound: 'Deposit not found',
      notYourDeposit: 'Not your deposit',
      invalidWithdrawAmount: 'Invalid net amount after fee.',
      insufficientWithdraw: 'Insufficient balance for this withdrawal.',
      invalidInventory: 'Invalid machine inventory',
      unknownMachineType: 'Unrecognized machine type',
      invalidMachineStats: 'Machine stats out of range',
      invalidBalance: 'Invalid balance',
      localAccountReady: 'Local account ready',
      devMcmAdded: '+{{amount}} MCM added (dev)',
      invalidQuantity: 'Invalid quantity (0.01 – 1,000,000)',
      minWithdraw: 'Minimum withdrawal: {{min}} MCM (${{min}} USD)',
      insufficientWithdrawBalance: 'Insufficient balance to withdraw',
      withdrawalsProcessed: '{{count}} withdrawal(s) processed.',
      noWithdrawalsReady: 'No withdrawals ready to process.',
      machineRepaired: 'Machine repaired',
      noMachinesNeedEnergy: 'No machines need energy',
      insufficientEnergyBalance: 'Insufficient balance for energy',
      blizzardOnly: 'Only available during a blizzard',
      machineNotFound: 'Machine not found',
      notFrozen: 'This machine is not frozen',
      repairBeforeResume: 'Repair the machine before resuming',
      miningResumed: 'Mining resumed',
      payEnergyBeforeClaim: 'Pay energy before claiming rewards',
      nothingToClaim: 'Nothing to claim (wait 24 h since last claim)',
      rewardsClaimedDev: 'Rewards claimed',
      cannotEvolveMore: 'This machine cannot evolve further',
      needTwoActiveSame: 'You need 2 active machines of the same type',
      fragmentUndetermined: 'Could not determine evolution fragment',
      needFragments: 'You need {{required}}× {{fragment}} (you have {{owned}})',
      fusedInto: 'Fused into {{type}}',
      cancelListingFirst: 'Cancel marketplace listing before selling to system',
      machineNotInFarm: 'Machine not found in your farm',
      waitBeforeSystemSell: 'Wait 24 h after buy or fusion before selling to system',
      cannotSellToSystem: 'This machine cannot be sold to the system',
      listingNotFound: 'Listing not found',
      cancelOwnOnly: 'You can only cancel your own listings',
      insufficientBuyBalance: 'Insufficient balance',
      invalidRecipientEmail: 'Enter a valid recipient email',
      cancelBeforeSend: 'Cancel marketplace listing before sending',
      insufficientTransferFee: 'Insufficient balance · transfer fee: {{fee}} MCM',
      feeCalcFailed: 'Could not calculate transfer fee',
      configNotFound: 'Configuration not found',
      boxUnavailable: 'Box not available',
      invalidBoxQuantity: 'Invalid quantity (1, 3, 5 or 10)',
      openedBox: 'Opened {{name}}: {{summary}}',
      simulated24h: '+24 h simulated · {{count}} machine(s) can claim{{disaster}}',
      disasterActivated: '{{icon}} {{name}} activated',
      noActiveDisaster: 'No active disaster',
      disasterDeactivated: '{{icon}} {{name}} deactivated',
      boughtMachine: 'Bought {{machineType}}',
      energyPaidBlizzard: 'Energy paid (×2 due to blizzard){{extra}}',
      energyPaidExtra: ' · {{days}} days prepaid energy',
      energyPaidDev: 'Energy paid{{note}}{{extra}}',
      tutorialSaved: 'Tutorial saved',
      cryptoProdOnly: 'Crypto deposits available in production only',
      surpriseBoxDefault: 'Surprise box',
    },
  },
  nationalities: {
    argentina: 'Argentina',
    bolivia: 'Bolivia',
    brasil: 'Brazil',
    chile: 'Chile',
    colombia: 'Colombia',
    costaRica: 'Costa Rica',
    cuba: 'Cuba',
    ecuador: 'Ecuador',
    elSalvador: 'El Salvador',
    espana: 'Spain',
    estadosUnidos: 'United States',
    guatemala: 'Guatemala',
    honduras: 'Honduras',
    mexico: 'Mexico',
    nicaragua: 'Nicaragua',
    panama: 'Panama',
    paraguay: 'Paraguay',
    peru: 'Peru',
    puertoRico: 'Puerto Rico',
    republicaDominicana: 'Dominican Republic',
    uruguay: 'Uruguay',
    venezuela: 'Venezuela',
    alemania: 'Germany',
    canada: 'Canada',
    china: 'China',
    francia: 'France',
    india: 'India',
    italia: 'Italy',
    japon: 'Japan',
    portugal: 'Portugal',
    reinoUnido: 'United Kingdom',
    otro: 'Other',
  },
  dev: {
    invalidQuantity: 'Invalid quantity (0.01 – 1,000,000)',
    minWithdraw: 'Minimum withdrawal: {{min}} MCM (${{min}} USD)',
    invalidAmount: 'Invalid amount',
    insufficientBalance: 'Insufficient balance to withdraw',
    withdrawalsProcessed: '{{count}} withdrawal(s) processed.',
    noWithdrawalsReady: 'No withdrawals ready to process.',
    simulated24h: '+24 h simulated · {{count}} machine(s) can claim{{disaster}}',
    disasterActivated: '{{icon}} {{name}} activated',
    noActiveDisaster: 'No active disaster',
    disasterDeactivated: '{{icon}} {{name}} deactivated',
    invalidMachineType: 'Invalid machine type',
    insufficientBalanceBuy: 'Insufficient balance',
    boxUnavailable: 'Box not available',
    invalidBoxQuantity: 'Invalid quantity (1, 3, 5 or 10)',
    machineNotFound: 'Machine not found',
    configNotFound: 'Configuration not found',
    insufficientRepair: 'Insufficient balance to repair',
    noMachinesNeedEnergy: 'No machines need energy',
    insufficientEnergy: 'Insufficient balance for energy',
    blizzardOnly: 'Only available during a blizzard',
    notFrozen: 'This machine is not frozen',
    repairBeforeResume: 'Repair the machine before resuming',
    payEnergyBeforeClaim: 'Pay energy before claiming rewards',
    nothingToClaim: 'Nothing to claim (wait 24 h since last claim)',
    cannotEvolveMore: 'This machine cannot evolve further',
    needTwoActive: 'You need 2 active machines of the same type',
    fragmentUndetermined: 'Could not determine evolution fragment',
    cancelListingFirst: 'Cancel marketplace listing before selling to system',
    machineNotInFarm: 'Machine not found in your farm',
    resumeBeforeSell: 'Resume the machine before selling',
    waitBeforeSystemSell: 'Wait 24 h after buy or fusion before selling to system',
    cannotSellToSystem: 'This machine cannot be sold to the system',
    invalidPrice: 'Enter a valid price',
    alreadyListed: 'This machine is already on the marketplace',
    listingNotFound: 'Listing not found',
    cancelOwnOnly: 'You can only cancel your own listings',
    cannotBuyOwn: 'You cannot buy your own listing',
    invalidRecipient: 'Enter a valid recipient email',
    cannotSendSelf: 'You cannot send equipment to yourself',
    cancelBeforeSend: 'Cancel marketplace listing before sending',
    insufficientTransferFee: 'Insufficient balance · transfer fee: {{fee}} MCM',
    feeCalcFailed: 'Could not calculate transfer fee',
    cryptoProdOnly: 'Crypto deposits available in production only',
  },
  fragments: {
    inventoryTitle: 'Fragment inventory',
    inventorySubtitle: 'You need {{count}} of the same type for each evolution.',
    total: '{{count}} total',
    surpriseBox: {
      andromeda: { name: 'ANDROMEDA Box', tagline: 'Gen 1 fragments · 3 per box' },
      nebula: { name: 'NEBULA Box', tagline: 'Gen 2 fragments · 3 per box' },
      titangrid: { name: 'TITAN-GRID Box', tagline: 'Gen 3 fragments · 3 per box' },
      voidrunner: { name: 'VOID-RUNNER Box', tagline: 'Gen 4 fragments · 3 per box' },
      genesisprime: { name: 'GENESIS-PRIME Box', tagline: 'Gen 5 fragments · 3 per box' },
    },
    modal: {
      boxesOpened: '{{count}} boxes opened',
      boxOpened: 'Box opened',
      opening: 'Opening…',
      obtained: 'You got {{count}} fragments!',
      obtainedBulk: ' ({{boxes}} boxes × 3)',
      awesome: 'Awesome!',
    },
  },
  modals: {
    sell: {
      title: 'Sell on Marketplace',
      subtitle: 'The machine leaves your farm until sold or listing is cancelled.',
      suggestedPrice: 'Suggested price',
      maxDurability: 'Max durability',
      maxWear: 'Max wear',
      currentDurability: 'Current durability',
      showBreakdown: 'Show price breakdown ▾',
      hideBreakdown: 'Hide breakdown ▴',
      catalogPrice: 'Catalog price',
      evolutionTier: 'Evolution (tier {{tier}})',
      usageBonus: 'Accumulated use',
      profitability: 'Profitability',
      condition: 'Condition',
      priceRange: 'Range: {{min}} – {{max}} MCM',
      instantSell: 'Instant sell to system',
      systemDiscount: 'System discount',
      evolutionFragments: 'Evolution fragments',
      capApplied: 'Cap applied: max. 85% of catalog',
      sellToSystem: 'Sell to system · {{price}} MCM',
      cooldown: 'Available in {{hours}} (24 h cooldown)',
      yourPrice: 'Your sale price (marketplace)',
      useSuggested: 'Use suggested price',
      publish: 'Publish on marketplace',
    },
    transfer: {
      title: 'Send to another account',
      subtitle: 'The machine leaves your farm. {{fee}}% fee of catalog price.',
      transferFee: 'Transfer fee',
      catalogPrice: 'Catalog price',
      feePercent: 'Fee ({{percent}}%)',
      yourBalance: 'Your balance',
      recipientEmail: 'Recipient email',
      recipientPlaceholder: 'friend@example.com',
      localHint: 'Local mode: try with {{email}} (demo account in registry).',
      insufficientFee: 'Insufficient balance to pay the fee.',
      send: 'Send · {{fee}} MCM',
    },
    evolution: {
      badge: 'Evolution',
      fusing: 'Fusing…',
      completed: 'Evolution complete!',
      unitsAndFragments: '2 units + fragments',
      productionBonus: 'EVO {{tier}} · +5% production vs 2× previous',
      incredible: 'Incredible!',
    },
    surpriseBox: {
      boxesOpened: '{{count}} boxes opened',
      boxOpened: 'Box opened',
      opening: 'Opening…',
      obtained: 'You got {{count}} fragments!',
      obtainedBulk: ' ({{boxes}} boxes × 3)',
      awesome: 'Awesome!',
    },
    shopDetail: {
      price: 'Price',
      production: 'Production',
      energy: 'Energy',
      netPerDay: 'Net / day',
      roi: 'ROI',
      repair: 'Repair',
      buy: 'Buy · {{price}} MCM',
      insufficientBalance: 'Insufficient balance',
      shortfall: 'Need {{amount}} MCM',
      close: 'Close',
      evolutionLine: 'Evolution line',
      levels: '{{count}} levels',
      fusionHint: 'Fuse 2 active units of the same tier + 10 fragments. Each evolution: +5% production vs sum of 2 from previous tier.',
      inShop: 'In shop',
      mostPopular: 'Most popular',
    },
  },
  farmGrid: {
    columns: 'Columns',
    gapCompact: 'Compact',
    gapNormal: 'Normal',
    gapWide: 'Wide',
    fewerColumns: 'Fewer columns',
    moreColumns: 'More columns',
    changeGap: 'Change spacing',
    ariaLabel: 'Farm grid',
  },
};

// Spanish (current app language)
const es = JSON.parse(JSON.stringify(en));
Object.assign(es.languageGate, { title: 'Elige tu idioma', body: 'Selecciona el idioma de Cripto Machine. Podrás cambiarlo después en ajustes.', continue: 'Continuar' });
Object.assign(es.app.loading, { session: 'Cargando sesión…', farm: 'Cargando tu granja…', default: 'Iniciando minería...' });
Object.assign(es.app.error, { title: 'No se pudo cargar tu cuenta', reload: 'Volver al inicio de sesión' });
Object.assign(es.app, { footer: 'Cripto Machine · Transacciones validadas en servidor' });
Object.assign(es.gates.deviceMode, { step: 'Paso 1', title: '¿Cómo vas a jugar?', body: 'Elige el tipo de dispositivo para adaptar la interfaz. Puedes cambiarlo después en el inicio de sesión.', continue: 'Continuar', toggleLabel: 'Tipo de dispositivo' });
Object.assign(es.gates.deviceMode.tablet, { hint: 'Pantalla amplia, interfaz completa', hintShort: 'Interfaz actual' });
Object.assign(es.gates.deviceMode.smartphone, { hint: 'UI compacta, navegación inferior', hintShort: 'UI compacta' });
Object.assign(es.gates.performance, { label: 'Rendimiento gráfico' });
Object.assign(es.gates.performance.normal, { label: 'Normal', hint: 'Efectos completos' });
Object.assign(es.gates.performance.low, { label: 'Bajo', hint: 'Más fluido en móviles débiles' });
Object.assign(es.gates.pwa, { step: 'Paso 2 — Instalación', desktopTitle: 'Solo en móvil', installTitle: 'Instala el juego', installBody: 'Cripto Machine funciona como una app en tu teléfono. Debes instalarla una vez; después la abres desde el icono en pantalla completa y en horizontal.', installNative: 'Instalar acceso directo', installIos: 'Añadir acceso directo (Safari)', installing: 'Instalando…', installSubNative: 'Toca para añadir el icono en tu inicio', installSubIos: 'Sigue los pasos de Safari abajo', installSubAndroid: 'Menú ⋮ → Instalar aplicación', androidTitle: 'Android — Chrome', iosTitle: 'iPhone / iPad — Safari', iosSafariWarning: 'En iPhone la instalación solo funciona con Safari. Si usas Chrome, copia el enlace y ábrelo en Safari.', rotateTitle: 'Gira tu dispositivo', rotateBody: 'El juego solo funciona en horizontal. Pon el teléfono en modo apaisado.', appDetected: 'App detectada. Si no entras al juego, cierra el navegador y abre desde el icono del inicio.' });
Object.assign(es.gates.update, { checkingTitle: 'Verificando actualización', checkingSubtitle: 'Comprobando si hay una nueva versión del juego…', downloadingTitle: 'Descargando actualización', downloadingSubtitle: 'Preparando los últimos cambios…', completeTitle: 'Actualización completa', completeSubtitle: 'La nueva versión está lista. Reinicia la app para aplicarla.', bootSubtitle: 'Iniciando…', restart: 'Reiniciar app' });
Object.assign(es.auth.login, { secureBadge: 'Acceso seguro', heroTagline: 'Granja ASIC, economía en tiempo real y progreso en la nube.', heroBullet1: 'Compra, evoluciona y fusiona máquinas', heroBullet2: 'Energía y reparación cada 24 h', heroBullet3: 'Correo o modo local', signIn: 'Iniciar sesión', createAccount: 'Crear cuenta', tabLogin: 'Entrar', tabRegister: 'Registro', email: 'Correo', password: 'Contraseña', confirm: 'Confirmar', emailPlaceholder: 'tu@correo.com', confirmPlaceholder: 'Repite', submitLogin: 'Entrar', localMode: 'Modo local', footnote: 'Simulador P2E · No es asesoramiento financiero', firebaseHint: 'Añade Firebase en .env.local', accessFailed: 'No se pudo completar el acceso' });
Object.assign(es.auth.email, { emailInUse: 'Ya existe una cuenta con ese correo. Inicia sesión o usa otro email.', invalidEmail: 'El correo electrónico no es válido.', weakPassword: 'La contraseña debe tener al menos {{min}} caracteres.', wrongCredentials: 'Correo o contraseña incorrectos.', wrongPassword: 'Contraseña incorrecta.', tooManyRequests: 'Demasiados intentos. Espera un momento e inténtalo de nuevo.', operationNotAllowed: 'Email/contraseña no está activado en Firebase Authentication → Sign-in method.', networkFailed: 'Sin conexión. Comprueba tu internet.', generic: 'No se pudo completar el acceso con correo y contraseña.', invalidEmailInput: 'Indica un correo válido.', passwordMin: 'La contraseña debe tener al menos {{min}} caracteres.', passwordsMismatch: 'Las contraseñas no coinciden.' });
Object.assign(es.auth.google, { popupClosed: 'Cerraste la ventana de Google. Inténtalo de nuevo.', popupBlocked: 'El navegador bloqueó la ventana emergente. Se usará redirección.', cancelledPopup: 'Ya hay un inicio de sesión en curso. Espera un momento.', networkFailed: 'Sin conexión. Comprueba tu internet e inténtalo otra vez.', unauthorizedDomain: 'Dominio no autorizado. En Firebase → Authentication → Dominios autorizados, añade tu URL (localhost, .web.app, .firebaseapp.com).', operationNotAllowed: 'Google no está activado. En Firebase Console → Authentication → Sign-in method, habilita Google.', accountExists: 'Ya existe una cuenta con ese email usando otro método de acceso.', permissionDenied: 'Permisos insuficientes. Vuelve a iniciar sesión o contacta al administrador del proyecto Firebase.', insufficientPermissions: 'Permisos insuficientes. Comprueba dominios autorizados y que Firestore esté activo en tu proyecto Firebase.', generic: 'No se pudo iniciar sesión con Google.' });
Object.assign(es.auth.context, { localPlayerName: 'Jugador local', loadProfileFailed: 'No se pudo cargar el perfil', firebaseConfig: 'Configura Firebase en .env.local (ver .env.example).', authConnectFailed: 'No se pudo conectar con Firebase Auth.', firebaseNotConfigured: 'Firebase no está configurado. Revisa .env.local', sessionExpired: 'Tu sesión expiró. Cierra sesión y vuelve a entrar con tu correo.' });
Object.assign(es.nav.tabs, { farm: 'Granja', shop: 'Tienda', fusion: 'Fusión', bank: 'Banco' });
Object.assign(es.nav, { mainAria: 'Navegación principal', profileMenu: 'Menú de perfil' });
Object.assign(es.dashboard, { balance: 'Balance', coupons: 'Cupones', logout: 'Cerrar sesión', restartGame: '↺ Reiniciar partida', totalProduction: 'Producción total', energyCost: 'Coste energía', activeMachines: 'Máquinas activas', buyFirstAsic: 'Compra tu primera ASIC' });
Object.assign(es.farm, { emptyTitle: 'Tu granja está vacía', emptyDescription: 'Reclama el bono en el Banco y compra tu primera máquina ASIC en la Tienda para empezar a minar MCM.', title: 'Granja de minería', subtitle: 'Toca una tarjeta para ver detalles. Paga energía cada 24 h o las máquinas se apagan.', claimAll: 'Reclamar todo', payEnergy: 'Pagar energía' });
Object.assign(es.machine.status, { active: 'Activa', offline: 'Apagada', maintenance: 'Mantenimiento', broken: 'Averiada', dirty: 'Sucia' });
Object.assign(es.machine.card, { production: 'Producción', energy: 'Energía', durability: 'Durabilidad', firstRewardIn: 'Primera recompensa en ~{{hours}} h · Toca la tarjeta para detalles', prepaidEnergy: 'Energía prepagada · {{days}} días restantes', frozenBlizzard: 'Congelada por nevada · reanuda manualmente', noEnergy: 'Sin energía · paga cada 24 h para seguir minando', resumeMining: 'Reanudar minería', payEnergyButton: 'Pagar energía · {{cost}} MCM', repair: 'Reparar', claimRewards: 'Reclamar recompensas', payEnergyFirst: 'Pagar energía primero', cooldown: 'En cooldown · ~{{hours}} h', payEnergyToTurnOn: 'Paga energía para encender', payEnergyBeforeClaim: 'Paga energía antes de reclamar' });
Object.assign(es.machine.detail, { totalProduced: 'Total producido', daysOperating: 'Días en operación', netProfitPerDay: 'Beneficio neto / día', repairPenalty: 'Penalización por reparaciones', maxDurability: 'Durabilidad máxima', wearPerClaim: 'Desgaste por reclamación', daysUntilMaintenance: 'Días hasta mantenimiento', requiresRepair: 'Requiere reparación', nextReward: 'Próxima recompensa', availableNow: 'Disponible ahora', prepaidEnergy: 'Energía prepagada', repairCost: 'Coste de reparación', repairCycle: 'Ciclo de reparación', unitId: 'ID unidad', currentDurability: 'Durabilidad actual', evolution: 'Evolución', available: 'Disponible', notAvailable: 'No disponible', activeUnits: 'Unidades activas', fragments: 'Fragmentos', forEvolution: 'Para evolucionar', sell: 'Vender', send: 'Enviar', resumeToSell: 'Reanuda la minería para vender o enviar', close: 'Cerrar', days: 'días' });
Object.assign(es.machine.stats, { noEvolutionLine: 'Esta unidad no tiene línea de evolución', maxEvolution: 'Has alcanzado la evolución máxima ({{line}})', mustBeActive: 'La máquina debe estar activa para evolucionar', needTwoUnits: 'Necesitas 2 unidades {{name}} activas (tienes {{count}})', needFragments: 'Necesitas {{required}}× {{fragment}} (tienes {{owned}})', canFuse: 'Puedes fusionar 2× {{from}} → {{to}}', sameTierCount: 'Unidades activas del mismo tier: {{count}}/2' });
Object.assign(es.shop, { title: 'Tienda ASIC', subtitle: 'Fusiona 2 unidades + fragmentos: la evolución produce un 5 % más que la suma de los 2 mineros del tier anterior.', referralTitle: 'Programa de referidos', referralBody: 'Comparte tu enlace. Cuando un amigo haga su primera compra, recibes 2 cupones de energía.', copyLink: 'Copiar enlace', linkCopied: 'Enlace copiado', surpriseBoxesTitle: 'Cajas sorpresa', surpriseBoxesSubtitle: 'Cada caja corresponde a una serie y suelta 3 fragmentos. Los fragmentos de evoluciones avanzadas son más raros.' });
Object.assign(es.shop.surpriseBox, { defaultBoxName: 'Caja sorpresa' });
Object.assign(es.shop.catalog, { andromedaV0: 'Minero base · evolución +5 % producción', nebulaV1: 'AURORA · evoluciona hasta SUPERNOVA', titanGridV1: 'NODE · red industrial Gen 3', voidRunnerV1: 'SHADE · velocidad del vacío Gen 4', genesisPrimeV1: 'SPARK · elite absoluta Gen 5' });
Object.assign(es.fusion, { title: 'Evolución de máquinas', subtitle: 'Fusiona 2 unidades idénticas y 10 fragmentos: +5 % producción vs la suma de 2 del tier anterior.', needTwoActive: 'Necesitas 2 unidades activas', missingFragments: 'Faltan {{count}} fragmentos', evolve: 'Evolucionar', machinesCount: '{{owned}}/2 máquinas', fragmentsCount: '{{owned}}/{{required}} frag.' });
Object.assign(es.marketplace, { subtitle: 'Compra equipos de otros mineros o gestiona tus anuncios. Mismo formato que la tienda: precio, rentabilidad y estado en la tarjeta.', comingSoonDescription: 'La compra y venta entre jugadores estará disponible pronto. Por ahora puedes usar el modo local para probar el mercado.', myListings: 'Mis anuncios', onSale: 'En venta', onSaleEmpty: 'Publica una máquina desde tu granja o espera nuevos listados.', noOtherListings: 'Sin anuncios ajenos', noOtherListingsDescription: 'Reclama el bono, compra en la Tienda o publica un equipo desde la Granja.', cancelAndRecover: 'Cancelar y recuperar', buy: 'Comprar · {{price}} MCM', insufficientBalance: 'Saldo insuficiente' });
Object.assign(es.bank, { title: 'Banco MCM', subtitle: 'Gestiona tu monedero, cupones de energía y bonos.', availableBalance: 'Saldo disponible', accountTitle: 'Tu cuenta', email: 'Email', playerId: 'ID jugador', status: 'Estado', statusActive: '● Activo', energyCoupons: 'Cupones de energía', estimatedSavings: 'Ahorro estimado', savingsTrend: 'Al pagar energía', devRechargeTitle: 'Agregar MCM', devRechargeBody: 'Simula una recarga al monedero. Escribe el monto o usa un acceso rápido.', rechargePlaceholder: 'Monto a recargar (MCM)', recharge: 'Recargar', invalidRechargeAmount: 'Introduce un monto de recarga válido' });
Object.assign(es.withdraw, { title: 'Retirar MCM', withdraw: 'Retirar', invalidAmount: 'Introduce un monto válido', insufficientBalance: 'Saldo insuficiente', historyTitle: 'Historial de retiros', historyEmpty: 'Aún no hay retiros registrados', statusCompleted: 'Procesado', statusProcessing: 'Procesando…', devDelay: '15 s (modo dev)' });
Object.assign(es.deposit.crypto, { realRecharge: 'Recarga real', title: 'Depositar con crypto', body: 'Compra MCM con USDT (BSC / TRC20) o Bitcoin. 1 MCM = 1 USD.', createDeposit: 'Crear depósito', created: 'Depósito creado — envía el pago crypto', credited: '¡MCM acreditados!', pending: 'Pago aún pendiente de confirmación', pendingPayments: 'Pagos pendientes', recentHistory: 'Historial reciente', verifyPayment: 'Verificar pago', copy: 'Copiar', copied: 'Copiado al portapapeles', payAddress: 'Dirección de pago', creditedStatus: 'Acreditado', expired: 'Expirado' });
Object.assign(es.deposit.crypto.status, { waiting: 'Esperando pago', confirming: 'Confirmando en red', confirmed: 'Confirmado', sending: 'Procesando', partially_paid: 'Pago parcial', finished: 'Completado', failed: 'Fallido', refunded: 'Reembolsado', expired: 'Expirado' });
Object.assign(es.onboarding.profile, { welcome: 'Bienvenido', title: 'Completa tu perfil', body: 'Antes de jugar, necesitamos algunos datos básicos. Solo los verás tú en tu cuenta.', birthdate: 'Fecha de nacimiento', selectNationality: 'Selecciona…', continue: 'Continuar al juego', errors: { nicknameRequired: 'El nickname es obligatorio', nicknameFormat: '3–16 caracteres: letras, números o _', invalidDate: 'Fecha inválida', futureDate: 'La fecha no puede ser futura', minAge: 'Debes tener al menos {{age}} años', invalidBirthdate: 'Fecha de nacimiento no válida', nationalityRequired: 'Selecciona tu nacionalidad', invalidNationality: 'Nacionalidad no válida' } });
Object.assign(es.onboarding.tutorial, { skip: 'Saltar', back: 'Atrás', next: 'Siguiente', startPlaying: '¡Empezar a jugar!', progress: 'Tutorial · {{current}}/{{total}}', understood: 'Entendido', greeting: '¡Hola, {{name}}! ', firstVisit: 'Primera visita · {{area}}' });
Object.assign(es.onboarding.tutorial.steps.bank, { title: 'Banco — tu capital', body: 'En el Banco, recarga MCM con cripto (USDT o Bitcoin) para comprar tu primera máquina.', tab: 'Banco' });
Object.assign(es.onboarding.tutorial.steps.shop, { title: 'Tienda — compra ASIC', body: 'En la Tienda, elige un minero (p. ej. AntMiner-Alpha). Cada máquina produce MCM al día y consume energía.', tab: 'Tienda' });
Object.assign(es.onboarding.tutorial.steps.farm, { title: 'Granja — minería activa', body: 'En la Granja ves tus máquinas. Cada 24 h reclama recompensas, paga energía con cupones o MCM y repara cuando baje la durabilidad.', tab: 'Granja' });
Object.assign(es.onboarding.tutorial.steps.fusion, { title: 'Fusión — evoluciona', body: 'Con dos máquinas idénticas del mismo nivel, ve a Fusión para combinarlas y subir de nivel con más producción.', tab: 'Fusión' });
Object.assign(es.onboarding.tutorial.steps.marketplace, { title: 'Marketplace y más', body: 'En el Marketplace puedes vender máquinas a otros jugadores. Arriba ves el balance, cupones y recompensas acumuladas.', tab: 'Marketplace' });
Object.assign(es.onboarding.tutorial.areas.bank, { title: 'Banco — tu capital', body: 'Recarga MCM con cripto (USDT BSC, TRC20 o Bitcoin) para comprar mineros y pagar energía.' });
Object.assign(es.onboarding.tutorial.areas.shop, { title: 'Tienda — compra ASIC', body: 'Elige un minero (p. ej. AntMiner-Alpha). Cada máquina produce MCM al día y consume energía.' });
Object.assign(es.onboarding.tutorial.areas.farm, { title: 'Granja — minería activa', body: 'Aquí ves tus máquinas. Cada 24 h reclama recompensas, paga energía con cupones o MCM y repara cuando baje la durabilidad.' });
Object.assign(es.onboarding.tutorial.areas.fusion, { title: 'Fusión — evoluciona', body: 'Con dos máquinas idénticas del mismo nivel, combínalas para subir de nivel y producción.' });
Object.assign(es.onboarding.tutorial.areas.marketplace, { title: 'Marketplace', body: 'Vende máquinas a otros jugadores o compra equipos listados. El balance, cupones y recompensas están arriba.' });
Object.assign(es.disasters, { blizzard: { name: 'Nevada', effect: 'Minado pausado · energía ×2 · reanudar manualmente' }, storm: { name: 'Tormenta eléctrica', effect: 'Producción −50%' }, sandstorm: { name: 'Tormenta de arena', effect: 'Al activar: durabilidad al 20% · reparar cada 3 h' }, tornado: { name: 'Tornado', effect: '−30% durabilidad en todos los equipos' } });
Object.assign(es.audio, { title: 'Audio', menuAria: 'Menú de sonido', masterVolume: 'Volumen general', unmute: 'Activar', mute: 'Silenciar', channels: { background: 'Música de fondo', game: 'Música del juego', alerts: 'Música de alertas' } });
Object.assign(es.ui.common, { close: 'Cerrar', cancel: 'Cancelar', copy: 'Copiar', continue: 'Continuar' });
Object.assign(es.ui.aria, { close: 'Cerrar', mainNav: 'Navegación principal', profileMenu: 'Menú de perfil', soundMenu: 'Menú de sonido', uiScale: 'Tamaño de la interfaz', decreaseUi: 'Reducir interfaz', increaseUi: 'Ampliar interfaz', farmGrid: 'Cuadrícula de la granja', fewerColumns: 'Menos columnas', moreColumns: 'Más columnas', changeGap: 'Cambiar separación' });
Object.assign(es.ui.scale, { label: 'Tamaño de la interfaz' });
Object.assign(es.errors.firestore, { permissionDenied: 'No se pudo leer tu cuenta. Cierra sesión y vuelve a entrar con correo y contraseña. Si sigue fallando, recarga la página o prueba en otro navegador.', unauthenticated: 'Sesión expirada. Vuelve a iniciar sesión.' });
Object.assign(es.errors.callable, { permissionDenied: 'Permisos insuficientes en el servidor. Inicia sesión de nuevo o despliega las Cloud Functions del proyecto.', unauthenticated: 'Sesión no válida. Cierra sesión, vuelve a entrar con correo y contraseña e inténtalo de nuevo.', resourceExhausted: 'Demasiadas acciones seguidas. Espera un momento e inténtalo de nuevo.', insufficientPermissions: 'Permisos insuficientes. Cierra sesión, vuelve a entrar con correo y contraseña y comprueba que las Functions estén desplegadas.' });
Object.assign(es.errors.server, { fusionSuccess: 'Evolucionaste 2x {{from}} → {{to}}', transferSuccess: 'Equipo enviado a {{email}} · comisión {{fee}} MCM', profileSaved: 'Perfil guardado', tutorialCompleted: 'Tutorial completado', listingPublished: 'Anuncio publicado en el marketplace', systemSellSuccess: 'Vendiste al sistema por {{price}} MCM', listingCancelled: 'Anuncio cancelado · máquina devuelta a tu granja', purchaseComplete: 'Compra realizada · máquina añadida a tu granja', depositCreated: 'Depósito creado', alreadyCredited: 'Ya acreditado', mcmCredited: 'MCM acreditados', paymentPending: 'Pago pendiente', localAccountReady: 'Cuenta local lista', machineRepaired: 'Máquina reparada', miningResumed: 'Minería reanudada', rewardsClaimedDev: 'Recompensas reclamadas', fusedInto: 'Fusionaste en {{type}}', boughtMachine: 'Compraste {{machineType}}', tutorialSaved: 'Tutorial guardado', cryptoProdOnly: 'Depósitos crypto disponibles solo en producción', surpriseBoxDefault: 'Caja sorpresa', insufficientBalance: 'Saldo insuficiente', resumeBeforeSell: 'Reanuda la máquina antes de venderla', alreadyListed: 'Esta máquina ya está en el marketplace', cannotBuyOwn: 'No puedes comprar tu propio anuncio', invalidPrice: 'Indica un precio válido', cannotSendSelf: 'No puedes enviarte equipos a ti mismo', invalidBirthdate: 'Fecha de nacimiento inválida', futureBirthdate: 'La fecha no puede ser futura', minAge: 'Debes tener al menos 13 años', invalidNationality: 'Nacionalidad no válida' });
Object.assign(es.nationalities, { argentina: 'Argentina', bolivia: 'Bolivia', brasil: 'Brasil', chile: 'Chile', colombia: 'Colombia', costaRica: 'Costa Rica', cuba: 'Cuba', ecuador: 'Ecuador', elSalvador: 'El Salvador', espana: 'España', estadosUnidos: 'Estados Unidos', guatemala: 'Guatemala', honduras: 'Honduras', mexico: 'México', nicaragua: 'Nicaragua', panama: 'Panamá', paraguay: 'Paraguay', peru: 'Perú', puertoRico: 'Puerto Rico', republicaDominicana: 'República Dominicana', uruguay: 'Uruguay', venezuela: 'Venezuela', alemania: 'Alemania', canada: 'Canadá', china: 'China', francia: 'Francia', india: 'India', italia: 'Italia', japon: 'Japón', portugal: 'Portugal', reinoUnido: 'Reino Unido', otro: 'Otro' });
Object.assign(es.fragments, { inventoryTitle: 'Inventario de fragmentos', inventorySubtitle: 'Necesitas {{count}} del mismo tipo para cada evolución.' });
Object.assign(es.fragments.surpriseBox, { andromeda: { name: 'Caja ANDROMEDA', tagline: 'Fragmentos Gen 1 · 3 por caja' }, nebula: { name: 'Caja NEBULA', tagline: 'Fragmentos Gen 2 · 3 por caja' }, titangrid: { name: 'Caja TITAN-GRID', tagline: 'Fragmentos Gen 3 · 3 por caja' }, voidrunner: { name: 'Caja VOID-RUNNER', tagline: 'Fragmentos Gen 4 · 3 por caja' }, genesisprime: { name: 'Caja GENESIS-PRIME', tagline: 'Fragmentos Gen 5 · 3 por caja' } });
Object.assign(es.fragments.modal, { boxesOpened: '{{count}} cajas abiertas', boxOpened: 'Caja abierta', opening: 'Abriendo…', obtained: '¡Obtuviste {{count}} fragmentos!', obtainedBulk: ' ({{boxes}} cajas × 3)', awesome: '¡Genial!' });
Object.assign(es.modals.sell, { title: 'Vender en Marketplace', subtitle: 'La máquina sale de tu granja hasta vender o cancelar la publicación.', suggestedPrice: 'Precio sugerido', publish: 'Publicar en marketplace', sellToSystem: 'Vender al sistema · {{price}} MCM', yourPrice: 'Tu precio de venta (marketplace)', useSuggested: 'Usar precio sugerido' });
Object.assign(es.modals.transfer, { title: 'Enviar a otra cuenta', recipientEmail: 'Correo del destinatario', send: 'Enviar · {{fee}} MCM' });
Object.assign(es.modals.evolution, { badge: 'Evolución', fusing: 'Fusionando…', completed: '¡Evolución completada!', incredible: '¡Increíble!' });
Object.assign(es.farmGrid, { columns: 'Columnas', gapCompact: 'Compacta', gapNormal: 'Normal', gapWide: 'Amplia', ariaLabel: 'Cuadrícula de la granja' });

// Chinese
const zh = JSON.parse(JSON.stringify(en));
Object.assign(zh.languageGate, { title: '选择语言', body: '选择 Cripto Machine 的界面语言。之后可在设置中更改。', continue: '继续' });
Object.assign(zh.app.loading, { session: '正在加载会话…', farm: '正在加载您的矿场…', default: '正在启动挖矿…' });
Object.assign(zh.app.error, { title: '无法加载您的账户', reload: '返回登录' });
Object.assign(zh.app, { footer: 'Cripto Machine · 交易由服务器验证' });
Object.assign(zh.gates.deviceMode, { step: '步骤 1', title: '您将如何游玩？', body: '选择设备类型以适配界面。之后可在登录页更改。', continue: '继续', toggleLabel: '设备类型' });
Object.assign(zh.gates.deviceMode.tablet, { hint: '大屏，完整界面', hintShort: '当前界面' });
Object.assign(zh.gates.deviceMode.smartphone, { hint: '紧凑 UI，底部导航', hintShort: '紧凑 UI' });
Object.assign(zh.gates.performance, { label: '图形性能' });
Object.assign(zh.gates.performance.normal, { label: '正常', hint: '完整特效' });
Object.assign(zh.gates.performance.low, { label: '低', hint: '低配手机更流畅' });
Object.assign(zh.gates.pwa, { step: '步骤 2 — 安装', desktopTitle: '仅限移动端', desktopBody: 'Cripto Machine 专为手机或平板设计。在设备上打开此地址，并按 Android 或 iPhone 指南安装。', installTitle: '安装游戏', installBody: 'Cripto Machine 可作为手机应用运行。安装一次后，从主屏幕图标以横屏全屏打开。', installNative: '安装快捷方式', installIos: '添加快捷方式 (Safari)', installing: '正在安装…', installSubNative: '点击将图标添加到主屏幕', installSubIos: '请按下方 Safari 步骤操作', installSubAndroid: '菜单 ⋮ → 安装应用', androidTitle: 'Android — Chrome', iosTitle: 'iPhone / iPad — Safari', iosSafariWarning: '在 iPhone 上，仅 Safari 支持安装。若使用 Chrome，请复制链接并在 Safari 中打开。', otherHint: '在 Android 上使用 Chrome，在 iPhone 上使用 Safari。在浏览器菜单中查找安装或添加到主屏幕。', rotateTitle: '旋转设备', rotateBody: '游戏仅支持横屏。请将手机转为横向模式。', appDetected: '已检测到应用。若无法进入游戏，请关闭浏览器并从主屏幕图标打开。', troubleshootNoInstall: '看不到“安装”？刷新页面、在浏览器设置中清除站点数据，或尝试无痕模式后重试。', troubleshootWrongName: '安装时名称错误：卸载旧应用、清除站点数据，然后从官方链接重新安装。' });
Object.assign(zh.gates.pwa.androidSteps, { s1: '打开 Chrome 并访问游戏网址。', s2: '点击右上角 ⋮ 菜单，选择安装应用或添加到主屏幕。', s3: '确认名称为 Cripto Machine，然后点击安装。', s4: '从主屏幕图标打开游戏，而非 Chrome。将手机旋转为横屏。' });
Object.assign(zh.gates.pwa.iosSteps, { s1: '打开 Safari 并访问游戏网址。', s2: '点击分享按钮（底部带向上箭头的方框）。', s3: '向下滚动并选择添加到主屏幕。', s4: '点击添加。从主屏幕图标打开游戏并设为横屏。' });
Object.assign(zh.gates.update, { checkingTitle: '正在检查更新', checkingSubtitle: '正在检查是否有新版本…', downloadingTitle: '正在下载更新', downloadingSubtitle: '正在准备最新更改…', completeTitle: '更新完成', completeSubtitle: '新版本已就绪。重启应用以应用更新。', bootSubtitle: '正在启动…', restart: '重启应用' });
Object.assign(zh.auth.login, { secureBadge: '安全访问', heroTagline: 'ASIC 矿场、实时经济与云端进度。', heroBullet1: '购买、进化并融合矿机', heroBullet2: '每 24 小时支付能源与维修', heroBullet3: '邮箱或本地模式', signIn: '登录', createAccount: '创建账户', tabLogin: '登录', tabRegister: '注册', email: '邮箱', password: '密码', confirm: '确认', emailPlaceholder: 'you@email.com', passwordPlaceholder: '至少 {{min}} 位', confirmPlaceholder: '再次输入', submitLogin: '登录', submitRegister: '创建账户', or: '或', localMode: '本地模式', footnote: 'P2E 模拟器 · 非投资建议', firebaseHint: '在 .env.local 中添加 Firebase', accessFailed: '无法完成登录' });
Object.assign(zh.auth.email, { emailInUse: '该邮箱已注册。请登录或使用其他邮箱。', invalidEmail: '邮箱地址无效。', weakPassword: '密码至少需要 {{min}} 个字符。', wrongCredentials: '邮箱或密码错误。', wrongPassword: '密码错误。', tooManyRequests: '尝试次数过多。请稍后再试。', operationNotAllowed: 'Firebase Authentication → 登录方式 中未启用邮箱/密码。', networkFailed: '无网络连接。请检查互联网。', generic: '无法使用邮箱和密码完成登录。', invalidEmailInput: '请输入有效邮箱。', passwordMin: '密码至少需要 {{min}} 个字符。', passwordsMismatch: '两次密码不一致。' });
Object.assign(zh.auth.google, { popupClosed: '您关闭了 Google 窗口。请重试。', popupBlocked: '浏览器阻止了弹窗。将使用重定向。', cancelledPopup: '已有登录正在进行。请稍候。', networkFailed: '无网络连接。请检查互联网后重试。', unauthorizedDomain: '未授权域名。在 Firebase → Authentication → 已授权域名 中添加您的 URL（localhost、.web.app、.firebaseapp.com）。', operationNotAllowed: '未启用 Google。在 Firebase Console → Authentication → 登录方式 中启用 Google。', accountExists: '该邮箱已使用其他登录方式注册。', permissionDenied: '权限不足。请重新登录或联系 Firebase 项目管理员。', insufficientPermissions: '权限不足。请检查已授权域名并确认 Firestore 已在 Firebase 项目中启用。', generic: '无法使用 Google 登录。' });
Object.assign(zh.auth.context, { localPlayerName: '本地玩家', loadProfileFailed: '无法加载个人资料', firebaseConfig: '在 .env.local 中配置 Firebase（参见 .env.example）。', authConnectFailed: '无法连接 Firebase Auth。', firebaseNotConfigured: 'Firebase 未配置。请检查 .env.local', sessionExpired: '会话已过期。请退出并使用邮箱重新登录。' });
Object.assign(zh.nav.tabs, { farm: '矿场', shop: '商店', fusion: '融合', bank: '银行' });
Object.assign(zh.nav, { mainAria: '主导航', profileMenu: '个人资料菜单' });
Object.assign(zh.dashboard, { balance: '余额', coupons: '优惠券', logout: '退出登录', restartGame: '↺ 重启游戏', totalProduction: '总产量', energyCost: '能源成本', activeMachines: '活跃矿机', buyFirstAsic: '购买您的第一台 ASIC' });
Object.assign(zh.farm, { emptyTitle: '矿场为空', emptyDescription: '在银行领取奖金，并在商店购买第一台 ASIC 矿机，开始挖掘 MCM。', title: '挖矿矿场', subtitle: '点击卡片查看详情。每 24 小时支付能源，否则矿机会停机。', claimAll: '全部领取', payEnergy: '支付能源' });
Object.assign(zh.machine.status, { active: '运行中', offline: '已关机', maintenance: '维护中', broken: '故障', dirty: '脏污' });
Object.assign(zh.machine.card, { production: '产量', energy: '能源', durability: '耐久度', firstRewardIn: '首次奖励约 {{hours}} 小时后 · 点击卡片查看详情', prepaidEnergy: '预付能源 · 剩余 {{days}} 天', frozenBlizzard: '暴雪冻结 · 需手动恢复', noEnergy: '无能源 · 每 24 小时支付以继续挖矿', resumeMining: '恢复挖矿', payEnergyButton: '支付能源 · {{cost}} MCM', repair: '维修', claimRewards: '领取奖励', payEnergyFirst: '请先支付能源', cooldown: '冷却中 · 约 {{hours}} 小时', payEnergyToTurnOn: '支付能源以开机', payEnergyBeforeClaim: '领取前请先支付能源' });
Object.assign(zh.machine.detail, { totalProduced: '累计产量', daysOperating: '运行天数', netProfitPerDay: '净利润 / 天', repairPenalty: '维修惩罚', maxDurability: '最大耐久度', wearPerClaim: '每次领取损耗', daysUntilMaintenance: '距维护天数', requiresRepair: '需要维修', claimsRemaining: '约 {{count}} 次领取（{{count}} 天）', nextReward: '下次奖励', availableNow: '现在可领取', inHours: '约 {{hours}} 小时后', prepaidEnergy: '预付能源', prepaidDays: '{{days}} 天无需支付', repairCost: '维修费用', repairCostValue: '{{cost}} MCM（= 1 天产量 · 每 {{days}} 天）', repairCycle: '维修周期', repairCycleRemaining: '剩余约 {{days}} 天', unitId: '单位 ID', currentDurability: '当前耐久度', evolution: '进化', available: '可用', notAvailable: '不可用', activeUnits: '活跃单位', fragments: '碎片', forEvolution: '用于进化', evolveButton: '进化 → {{target}}', sell: '出售', send: '发送', resumeToSell: '恢复挖矿后方可出售或发送', close: '关闭', days: '天' });
Object.assign(zh.machine.stats, { noEvolutionLine: '该单位没有进化线', maxEvolution: '已达最高进化（{{line}}）', mustBeActive: '矿机必须处于运行状态才能进化', needTwoUnits: '需要 2 台活跃的 {{name}}（当前 {{count}} 台）', needFragments: '需要 {{required}}× {{fragment}}（拥有 {{owned}}）', canFuse: '可融合 2× {{from}} → {{to}}', sameTierCount: '同等级活跃单位：{{count}}/2' });
Object.assign(zh.shop, { title: 'ASIC 商店', subtitle: '融合 2 台单位 + 碎片：进化后产量比上一等级 2 台矿机之和高 5%。', referralTitle: '推荐计划', referralBody: '分享您的链接。好友首次购买后，您将获得 2 张能源优惠券。', referralBadge: '+2 优惠券', copyLink: '复制链接', linkCopied: '链接已复制', surpriseBoxesTitle: '惊喜箱', surpriseBoxesSubtitle: '每箱对应一个系列，掉落 3 个碎片。高级进化碎片更稀有。' });
Object.assign(zh.shop.surpriseBox, { quantity: '数量', quantityAria: '箱子数量', fragmentsTotal: '共 {{count}} 个碎片', price: '价格', priceBulk: '价格（{{qty}}×）', perUnit: '每个 {{price}}', openBox: '开箱', openBoxes: '开 {{count}} 箱', shortfall: '还需 {{amount}} MCM', fragmentsPerBox: '{{count}} 碎片/箱', fragmentsPerBoxLine: '每箱 {{count}} 个碎片', anyEvolution: '任意 {{series}} 进化', dropRates: '进化 1 ~{{evo1}}% · 进化 5 ~{{evo5}}%', evolveRequirement: '进化需要 {{count}} 个同类型碎片', defaultBoxName: '惊喜箱' });
Object.assign(zh.shop.catalog, { andromedaV0: '基础矿机 · 进化 +5% 产量', nebulaV1: 'AURORA · 进化至 SUPERNOVA', titanGridV1: 'NODE · 工业 Gen 3 网络', voidRunnerV1: 'SHADE · 虚空速度 Gen 4', genesisPrimeV1: 'SPARK · 绝对精英 Gen 5' });
Object.assign(zh.shop.detail, { price: '价格', production: '产量', energy: '能源', netPerDay: '净收益 / 天', roi: 'ROI', repair: '维修', perDay: '/天', roiDays: '约 {{days}} 天', buy: '购买 · {{price}} MCM', insufficientBalance: '余额不足', shortfall: '还需 {{amount}} MCM', close: '关闭', evolutionLine: '进化线', levels: '{{count}} 级', fusionHint: '融合 2 台同等级活跃单位 + 10 碎片。每次进化：产量比上一等级 2 台之和高 5%。', inShop: '在售', net: '净', fusionArrow: '2× → 下一级', fusionDown: '↓ 融合', mostPopular: '最受欢迎' });
Object.assign(zh.fusion, { title: '矿机进化', subtitle: '融合 2 台相同单位与 10 碎片：产量比上一等级 2 台之和高 5%。', gen: 'Gen {{n}}', machinesCount: '{{owned}}/2 台矿机', fragmentsCount: '{{owned}}/{{required}} 碎片', requiresFragments: '需要 {{count}}× {{fragment}}', needTwoActive: '需要 2 台活跃单位', missingFragments: '缺少 {{count}} 个碎片', evolve: '进化', productionArrow: '{{from}} → {{to}} MCM/天 · ⚡ {{energy}} MCM/天' });
Object.assign(zh.marketplace, { subtitle: '购买其他矿工的设备或管理您的挂单。与商店相同格式：价格、收益与状态显示在卡片上。', comingSoonDescription: '玩家间买卖即将上线。目前可使用本地模式体验市场。', myListings: '我的挂单', myListingsSubtitle: '已上架 {{count}} 台设备。取消后将退回矿场。', myListingsSubtitle_one: '已上架 {{count}} 台设备。取消后将退回矿场。', onSale: '出售中', onSaleEmpty: '从矿场上架矿机，或等待新挂单。', onSaleCount: '其他玩家 {{count}} 个挂单。', onSaleCount_one: '其他玩家 {{count}} 个挂单。', noOtherListings: '暂无其他挂单', noOtherListingsDescription: '领取奖金、在商店购买或从矿场上架设备。', cancelAndRecover: '取消并收回', buy: '购买 · {{price}} MCM', insufficientBalance: '余额不足' });
Object.assign(zh.bank, { title: 'MCM 银行', subtitle: '管理钱包、能源优惠券与奖金。', availableBalance: '可用余额', accountTitle: '您的账户', email: 'Email', playerId: '玩家 ID', status: '状态', statusActive: '● 活跃', energyCoupons: '能源优惠券', estimatedSavings: '预计节省', savingsTrend: '支付能源时', devRechargeLabel: '开发 · 模拟充值', devRechargeTitle: '添加 MCM', devRechargeBody: '模拟钱包充值。输入金额或使用快捷预设。', rechargePlaceholder: '充值金额 (MCM)', recharge: '充值', invalidRechargeAmount: '请输入有效充值金额' });
Object.assign(zh.withdraw, { devLabel: '开发 · 模拟提现', title: '提取 MCM', body: '最低 {{min}} MCM（${{min}} USD）。每次提现手续费 {{fee}}%。{{delay}} 后处理。', amountPlaceholder: '金额（最低 {{min}} MCM）', withdraw: '提取', invalidAmount: '请输入有效金额', minWithdraw: '最低提现：{{min}} MCM（${{min}} USD）', insufficientBalance: '余额不足', preview: '您将收到 {{net}} MCM · 手续费 {{fee}} MCM · 总计扣除 {{gross}} MCM', historyTitle: '提现记录', historyEmpty: '暂无提现记录', statusCompleted: '已处理', statusProcessing: '处理中…', statusPendingHours: '待处理 · 约 {{hours}} 小时', statusPendingMins: '待处理 · 约 {{mins}} 分钟', feeBalance: '手续费 {{fee}} · 余额：{{balance}} MCM', devDelay: '15 秒（开发模式）' });
Object.assign(zh.deposit.crypto, { realRecharge: '真实充值', title: '加密货币充值', sandboxWarning: '沙盒模式 — 测试支付，非真实资金。请使用 NOWPayments Sandbox 水龙头。', body: '使用 USDT（BSC / TRC20）或 Bitcoin 购买 MCM。1 MCM = 1 USD。', amountPlaceholder: 'USD 金额（{{min}}–{{max}}）', createDeposit: '创建充值', amountRange: '金额须在 ${{min}} 至 ${{max}} USD 之间', created: '充值已创建 — 请发送加密货币付款', credited: 'MCM 已到账！', pending: '付款仍待确认', pendingPayments: '待处理付款', recentHistory: '最近记录', verifyPayment: '验证付款', sendExact: '通过 {{asset}}（{{network}}）发送所示确切金额。NOWPayments 确认后自动到账 MCM（1 MCM = 1 USD）。', creditedWallet: '+{{amount}} MCM 已计入钱包。', amountToSend: '发送金额（{{currency}}）', payAddress: '付款地址', payQrAlt: '付款地址二维码', expiresIn: '{{time}} 后过期', expired: '已过期', creditedStatus: '已到账', copy: '复制', copied: '已复制到剪贴板' });
Object.assign(zh.deposit.crypto.assets.usdtBsc, { hint: 'Binance Smart Chain' });
Object.assign(zh.deposit.crypto.assets.usdtTrc20, { hint: 'Tron 网络' });
Object.assign(zh.deposit.crypto.assets.btc, { hint: '原生网络' });
Object.assign(zh.deposit.crypto.status, { waiting: '等待付款', confirming: '网络确认中', confirmed: '已确认', sending: '处理中', partially_paid: '部分付款', finished: '已完成', failed: '失败', refunded: '已退款', expired: '已过期' });
Object.assign(zh.onboarding.profile, { welcome: '欢迎', title: '完善个人资料', body: '开始游戏前，我们需要一些基本信息。仅您可在账户中查看。', nickname: '昵称', nicknamePlaceholder: 'miner_42', nicknameHint: '3–16 个字符，无空格', birthdate: '出生日期', nationality: '国籍', selectNationality: '请选择…', continue: '进入游戏', sessionExpired: '会话已过期。请退出并使用邮箱重新登录。', saveFailed: '无法保存个人资料', saveError: '保存出错', errors: { nicknameRequired: '昵称为必填项', nicknameFormat: '3–16 个字符：字母、数字或 _', invalidDate: '日期无效', futureDate: '日期不能为未来', minAge: '您必须年满 {{age}} 岁', invalidBirthdate: '出生日期无效', nationalityRequired: '请选择国籍', invalidNationality: '国籍无效' } });
Object.assign(zh.onboarding.tutorial, { skip: '跳过', back: '返回', next: '下一步', startPlaying: '开始游戏！', progress: '教程 · {{current}}/{{total}}', greeting: '您好，{{name}}！', firstVisit: '首次访问 · {{area}}', understood: '知道了' });
Object.assign(zh.onboarding.tutorial.steps.bank, { title: '银行 — 您的资金', body: '在银行使用加密货币（USDT 或 Bitcoin）充值 MCM，购买第一台矿机。', tab: '银行' });
Object.assign(zh.onboarding.tutorial.steps.shop, { title: '商店 — 购买 ASIC', body: '在商店选择矿机（如 AntMiner-Alpha）。每台矿机每日产出 MCM 并消耗能源。', tab: '商店' });
Object.assign(zh.onboarding.tutorial.steps.farm, { title: '矿场 — 活跃挖矿', body: '在矿场查看您的矿机。每 24 小时领取奖励，用优惠券或 MCM 支付能源，耐久下降时维修。', tab: '矿场' });
Object.assign(zh.onboarding.tutorial.steps.fusion, { title: '融合 — 进化', body: '拥有两台相同等级的相同矿机后，前往融合界面合并并提升等级与产量。', tab: '融合' });
Object.assign(zh.onboarding.tutorial.steps.marketplace, { title: 'Marketplace 及更多', body: '在 Marketplace 可向其他玩家出售矿机。顶部显示余额、优惠券与累计奖励。', tab: 'Marketplace' });
Object.assign(zh.onboarding.tutorial.areas.bank, { title: '银行 — 您的资金', body: '使用加密货币（USDT BSC、TRC20 或 Bitcoin）充值 MCM，购买矿机并支付能源。' });
Object.assign(zh.onboarding.tutorial.areas.shop, { title: '商店 — 购买 ASIC', body: '选择矿机（如 AntMiner-Alpha）。每台矿机每日产出 MCM 并消耗能源。' });
Object.assign(zh.onboarding.tutorial.areas.farm, { title: '矿场 — 活跃挖矿', body: '在此查看矿机。每 24 小时领取奖励，用优惠券或 MCM 支付能源，耐久下降时维修。' });
Object.assign(zh.onboarding.tutorial.areas.fusion, { title: '融合 — 进化', body: '拥有两台相同等级的相同矿机后，合并以提升等级与产量。' });
Object.assign(zh.onboarding.tutorial.areas.marketplace, { title: 'Marketplace', body: '向其他玩家出售矿机或购买挂单设备。余额、优惠券与奖励显示在顶部。' });
Object.assign(zh.disasters, { blizzard: { name: '暴雪', effect: '挖矿暂停 · 能源 ×2 · 需手动恢复' }, storm: { name: '雷暴', effect: '产量 −50%' }, sandstorm: { name: '沙尘暴', effect: '触发时：耐久 20% · 每 3 小时维修' }, tornado: { name: '龙卷风', effect: '所有设备耐久 −30%' } });
Object.assign(zh.audio, { title: '音频', menuAria: '声音菜单', settingsAria: '音频设置', masterVolume: '主音量', unmute: '取消静音', mute: '静音', channels: { background: '背景音乐', game: '游戏音乐', alerts: '警报音效' } });
Object.assign(zh.ui.common, { close: '关闭', cancel: '取消', copy: '复制', continue: '继续', loading: '加载中…', error: '错误', success: '成功', save: '保存', confirm: '确认', back: '返回', next: '下一步', skip: '跳过', yes: '是', no: '否', ok: '确定', days: '天', hours: '小时', minutes: '分钟' });
Object.assign(zh.ui.aria, { close: '关闭', closeModal: '关闭弹窗', mainNav: '主导航', profileMenu: '个人资料菜单', soundMenu: '声音菜单', uiScale: '界面大小', decreaseUi: '缩小界面', increaseUi: '放大界面', farmGrid: '矿场网格', fewerColumns: '减少列数', moreColumns: '增加列数', changeGap: '更改间距' });
Object.assign(zh.ui.scale, { label: '界面大小', decrease: '缩小界面', increase: '放大界面' });
Object.assign(zh.errors.firestore, { permissionDenied: '无法读取您的账户。请退出并使用邮箱和密码重新登录。若仍失败，请刷新页面或换用浏览器。', unauthenticated: '会话已过期。请重新登录。' });
Object.assign(zh.errors.callable, { permissionDenied: '服务器权限不足。请重新登录或部署项目 Cloud Functions。', unauthenticated: '会话无效。请退出，使用邮箱和密码重新登录后重试。', resourceExhausted: '操作过于频繁。请稍后再试。', insufficientPermissions: '权限不足。请退出并重新登录，确认 Functions 已部署。' });
Object.assign(zh.errors.server, { buySuccess: '成功购买 {{machineType}}', repairSuccess: 'ASIC {{asicId}} 维修成功', energyPaid: '能源费用支付成功', rewardsClaimed: '奖励领取成功', accountInitialized: '账户已初始化', accountCreated: '账户创建成功', fusionSuccess: '已进化 2× {{from}} → {{to}}', transferSuccess: '设备已发送至 {{email}} · 手续费 {{fee}} MCM', profileSaved: '个人资料已保存', tutorialCompleted: '教程已完成', listingPublished: '挂单已发布至 Marketplace', systemSellSuccess: '已出售给系统，获得 {{price}} MCM', listingCancelled: '挂单已取消 · 矿机已退回矿场', purchaseComplete: '购买完成 · 矿机已加入矿场', depositCreated: '充值已创建', alreadyCredited: '已到账', mcmCredited: 'MCM 已到账', paymentPending: '付款待处理', withdrawRequested: '提现申请已提交：您将收到 {{net}} MCM（手续费 {{fee}} MCM）。约 {{hours}} 小时后处理。', insufficientBalance: '余额不足', insufficientBalanceRepair: '维修余额不足', insufficientBalanceEnergy: '支付能源余额不足', noMachinesEnergy: '没有需要支付能源的矿机', needTwoMachines: '融合需要 2 台同类型活跃矿机', invalidMachineType: '矿机类型无效', userNotFound: '未找到用户', farmNotFound: '未找到矿场', asicNotFound: '未找到 ASIC', mustAuthenticate: '需要登录', resumeBeforeSell: '出售前请先恢复矿机运行', alreadyListed: '该矿机已在 Marketplace 上架', cannotBuyOwn: '不能购买自己的挂单', invalidPrice: '请输入有效价格', invalidRecipient: '请输入有效收件人邮箱', cannotSendSelf: '不能向自己发送设备', invalidBirthdate: '出生日期无效', futureBirthdate: '日期不能为未来', minAge: '您必须年满 13 岁', invalidNationality: '国籍无效', invalidAsset: '资产无效。请使用 BTC、USDT TRC20 或 USDT BSC。', depositNotFound: '未找到充值记录', notYourDeposit: '非您的充值', invalidWithdrawAmount: '扣除手续费后金额无效。', insufficientWithdraw: '余额不足以提现。', invalidInventory: '矿机库存无效', unknownMachineType: '无法识别的矿机类型', invalidMachineStats: '矿机属性超出范围', invalidBalance: '余额无效', localAccountReady: '本地账户已就绪', devMcmAdded: '已添加 +{{amount}} MCM（开发）', invalidQuantity: '数量无效（0.01 – 1,000,000）', minWithdraw: '最低提现：{{min}} MCM（${{min}} USD）', insufficientWithdrawBalance: '余额不足以提现', withdrawalsProcessed: '已处理 {{count}} 笔提现。', noWithdrawalsReady: '没有可处理的提现。', machineRepaired: '矿机已维修', noMachinesNeedEnergy: '没有需要能源的矿机', insufficientEnergyBalance: '支付能源余额不足', blizzardOnly: '仅在暴雪期间可用', machineNotFound: '未找到矿机', notFrozen: '该矿机未冻结', repairBeforeResume: '恢复前请先维修', miningResumed: '挖矿已恢复', payEnergyBeforeClaim: '领取前请先支付能源', nothingToClaim: '暂无可领取（距上次领取需满 24 小时）', rewardsClaimedDev: '奖励已领取', cannotEvolveMore: '该矿机无法继续进化', needTwoActiveSame: '需要 2 台同类型活跃矿机', fragmentUndetermined: '无法确定进化碎片', needFragments: '需要 {{required}}× {{fragment}}（拥有 {{owned}}）', fusedInto: '已融合为 {{type}}', cancelListingFirst: '出售给系统前请先取消 Marketplace 挂单', machineNotInFarm: '矿场中未找到该矿机', waitBeforeSystemSell: '购买或融合后需等待 24 小时才能出售给系统', cannotSellToSystem: '该矿机不能出售给系统', listingNotFound: '未找到挂单', cancelOwnOnly: '只能取消自己的挂单', insufficientBuyBalance: '余额不足', invalidRecipientEmail: '请输入有效收件人邮箱', cancelBeforeSend: '发送前请先取消 Marketplace 挂单', insufficientTransferFee: '余额不足 · 转账手续费：{{fee}} MCM', feeCalcFailed: '无法计算转账手续费', configNotFound: '未找到配置', boxUnavailable: '箱子不可用', invalidBoxQuantity: '数量无效（1、3、5 或 10）', openedBox: '已开启 {{name}}：{{summary}}', simulated24h: '模拟 +24 小时 · {{count}} 台矿机可领取{{disaster}}', disasterActivated: '{{icon}} {{name}} 已激活', noActiveDisaster: '当前无活跃灾害', disasterDeactivated: '{{icon}} {{name}} 已停用', boughtMachine: '已购买 {{machineType}}', energyPaidBlizzard: '能源已支付（暴雪 ×2）{{extra}}', energyPaidExtra: ' · 预付能源 {{days}} 天', energyPaidDev: '能源已支付{{note}}{{extra}}', tutorialSaved: '教程已保存', cryptoProdOnly: '加密货币充值仅在生产环境可用', surpriseBoxDefault: '惊喜箱' });
Object.assign(zh.dev, { invalidQuantity: '数量无效（0.01 – 1,000,000）', minWithdraw: '最低提现：{{min}} MCM（${{min}} USD）', invalidAmount: '金额无效', insufficientBalance: '余额不足以提现', withdrawalsProcessed: '已处理 {{count}} 笔提现。', noWithdrawalsReady: '没有可处理的提现。', simulated24h: '模拟 +24 小时 · {{count}} 台矿机可领取{{disaster}}', disasterActivated: '{{icon}} {{name}} 已激活', noActiveDisaster: '当前无活跃灾害', disasterDeactivated: '{{icon}} {{name}} 已停用', invalidMachineType: '矿机类型无效', insufficientBalanceBuy: '余额不足', boxUnavailable: '箱子不可用', invalidBoxQuantity: '数量无效（1、3、5 或 10）', machineNotFound: '未找到矿机', configNotFound: '未找到配置', insufficientRepair: '维修余额不足', noMachinesNeedEnergy: '没有需要能源的矿机', insufficientEnergy: '支付能源余额不足', blizzardOnly: '仅在暴雪期间可用', notFrozen: '该矿机未冻结', repairBeforeResume: '恢复前请先维修', payEnergyBeforeClaim: '领取前请先支付能源', nothingToClaim: '暂无可领取（距上次领取需满 24 小时）', cannotEvolveMore: '该矿机无法继续进化', needTwoActive: '需要 2 台同类型活跃矿机', fragmentUndetermined: '无法确定进化碎片', cancelListingFirst: '出售给系统前请先取消 Marketplace 挂单', machineNotInFarm: '矿场中未找到该矿机', resumeBeforeSell: '出售前请先恢复矿机运行', waitBeforeSystemSell: '购买或融合后需等待 24 小时才能出售给系统', cannotSellToSystem: '该矿机不能出售给系统', invalidPrice: '请输入有效价格', alreadyListed: '该矿机已在 Marketplace 上架', listingNotFound: '未找到挂单', cancelOwnOnly: '只能取消自己的挂单', cannotBuyOwn: '不能购买自己的挂单', invalidRecipient: '请输入有效收件人邮箱', cannotSendSelf: '不能向自己发送设备', cancelBeforeSend: '发送前请先取消 Marketplace 挂单', insufficientTransferFee: '余额不足 · 转账手续费：{{fee}} MCM', feeCalcFailed: '无法计算转账手续费', cryptoProdOnly: '加密货币充值仅在生产环境可用' });
Object.assign(zh.nationalities, { argentina: '阿根廷', bolivia: '玻利维亚', brasil: '巴西', chile: '智利', colombia: '哥伦比亚', costaRica: '哥斯达黎加', cuba: '古巴', ecuador: '厄瓜多尔', elSalvador: '萨尔瓦多', espana: '西班牙', estadosUnidos: '美国', guatemala: '危地马拉', honduras: '洪都拉斯', mexico: '墨西哥', nicaragua: '尼加拉瓜', panama: '巴拿马', paraguay: '巴拉圭', peru: '秘鲁', puertoRico: '波多黎各', republicaDominicana: '多米尼加', uruguay: '乌拉圭', venezuela: '委内瑞拉', alemania: '德国', canada: '加拿大', china: '中国', francia: '法国', india: '印度', italia: '意大利', japon: '日本', portugal: '葡萄牙', reinoUnido: '英国', otro: '其他' });
Object.assign(zh.fragments, { inventoryTitle: '碎片库存', inventorySubtitle: '每次进化需要 {{count}} 个同类型碎片。', total: '共 {{count}} 个' });
Object.assign(zh.fragments.surpriseBox, { andromeda: { name: 'ANDROMEDA 箱', tagline: 'Gen 1 碎片 · 每箱 3 个' }, nebula: { name: 'NEBULA 箱', tagline: 'Gen 2 碎片 · 每箱 3 个' }, titangrid: { name: 'TITAN-GRID 箱', tagline: 'Gen 3 碎片 · 每箱 3 个' }, voidrunner: { name: 'VOID-RUNNER 箱', tagline: 'Gen 4 碎片 · 每箱 3 个' }, genesisprime: { name: 'GENESIS-PRIME 箱', tagline: 'Gen 5 碎片 · 每箱 3 个' } });
Object.assign(zh.fragments.modal, { boxesOpened: '已开 {{count}} 箱', boxOpened: '箱子已开启', opening: '开启中…', obtained: '获得 {{count}} 个碎片！', obtainedBulk: '（{{boxes}} 箱 × 3）', awesome: '太棒了！' });
Object.assign(zh.modals.sell, { title: '在 Marketplace 出售', subtitle: '出售或取消挂单前，矿机将离开矿场。', suggestedPrice: '建议价格', maxDurability: '最大耐久度', maxWear: '最大损耗', currentDurability: '当前耐久度', showBreakdown: '显示价格明细 ▾', hideBreakdown: '隐藏明细 ▴', catalogPrice: '目录价格', evolutionTier: '进化（等级 {{tier}}）', usageBonus: '累计使用', profitability: '收益', condition: '状态', priceRange: '范围：{{min}} – {{max}} MCM', instantSell: '即时出售给系统', systemDiscount: '系统折扣', evolutionFragments: '进化碎片', capApplied: '已应用上限：目录价最高 85%', sellToSystem: '出售给系统 · {{price}} MCM', cooldown: '{{hours}} 后可用（24 小时冷却）', yourPrice: '您的售价（Marketplace）', useSuggested: '使用建议价格', publish: '发布至 Marketplace' });
Object.assign(zh.modals.transfer, { title: '发送至其他账户', subtitle: '矿机将离开矿场。手续费为目录价格的 {{fee}}%。', transferFee: '转账手续费', catalogPrice: '目录价格', feePercent: '手续费（{{percent}}%）', yourBalance: '您的余额', recipientEmail: '收件人邮箱', recipientPlaceholder: 'friend@example.com', localHint: '本地模式：可尝试 {{email}}（注册表中的演示账户）。', insufficientFee: '余额不足以支付手续费。', send: '发送 · {{fee}} MCM' });
Object.assign(zh.modals.evolution, { badge: '进化', fusing: '融合中…', completed: '进化完成！', unitsAndFragments: '2 台单位 + 碎片', productionBonus: 'EVO {{tier}} · 比 2× 上一级高 5% 产量', incredible: '太棒了！' });
Object.assign(zh.modals.surpriseBox, { boxesOpened: '已开 {{count}} 箱', boxOpened: '箱子已开启', opening: '开启中…', obtained: '获得 {{count}} 个碎片！', obtainedBulk: '（{{boxes}} 箱 × 3）', awesome: '太棒了！' });
Object.assign(zh.modals.shopDetail, { price: '价格', production: '产量', energy: '能源', netPerDay: '净收益 / 天', roi: 'ROI', repair: '维修', buy: '购买 · {{price}} MCM', insufficientBalance: '余额不足', shortfall: '还需 {{amount}} MCM', close: '关闭', evolutionLine: '进化线', levels: '{{count}} 级', fusionHint: '融合 2 台同等级活跃单位 + 10 碎片。每次进化：产量比上一等级 2 台之和高 5%。', inShop: '在售', mostPopular: '最受欢迎' });
Object.assign(zh.farmGrid, { columns: '列数', gapCompact: '紧凑', gapNormal: '正常', gapWide: '宽松', fewerColumns: '减少列数', moreColumns: '增加列数', changeGap: '更改间距', ariaLabel: '矿场网格' });

// Russian
const ru = JSON.parse(JSON.stringify(en));
Object.assign(ru.languageGate, { title: 'Выберите язык', body: 'Выберите язык Cripto Machine. Позже можно изменить в настройках.', continue: 'Продолжить' });
Object.assign(ru.app.loading, { session: 'Загрузка сессии…', farm: 'Загрузка фермы…', default: 'Запуск майнинга…' });
Object.assign(ru.app.error, { title: 'Не удалось загрузить аккаунт', reload: 'Вернуться к входу' });
Object.assign(ru.app, { footer: 'Cripto Machine · Транзакции проверяются на сервере' });
Object.assign(ru.gates.deviceMode, { step: 'Шаг 1', title: 'Как вы будете играть?', body: 'Выберите тип устройства для интерфейса. Можно изменить позже на экране входа.', continue: 'Продолжить', toggleLabel: 'Тип устройства' });
Object.assign(ru.gates.deviceMode.tablet, { hint: 'Большой экран, полный интерфейс', hintShort: 'Текущий интерфейс' });
Object.assign(ru.gates.deviceMode.smartphone, { hint: 'Компактный UI, нижняя навигация', hintShort: 'Компактный UI' });
Object.assign(ru.gates.performance, { label: 'Графическая производительность' });
Object.assign(ru.gates.performance.normal, { label: 'Нормальный', hint: 'Полные эффекты' });
Object.assign(ru.gates.performance.low, { label: 'Низкий', hint: 'Плавнее на слабых телефонах' });
Object.assign(ru.gates.pwa, { step: 'Шаг 2 — Установка', desktopTitle: 'Только мобильные', desktopBody: 'Cripto Machine создан для телефона или планшета. Откройте этот адрес на устройстве и установите по инструкции для Android или iPhone.', installTitle: 'Установите игру', installBody: 'Cripto Machine работает как приложение на телефоне. Установите один раз; затем открывайте с иконки на главном экране в полноэкранном альбомном режиме.', installNative: 'Установить ярлык', installIos: 'Добавить ярлык (Safari)', installing: 'Установка…', installSubNative: 'Нажмите, чтобы добавить иконку на главный экран', installSubIos: 'Следуйте шагам Safari ниже', installSubAndroid: 'Меню ⋮ → Установить приложение', androidTitle: 'Android — Chrome', iosTitle: 'iPhone / iPad — Safari', iosSafariWarning: 'На iPhone установка работает только в Safari. Если используете Chrome, скопируйте ссылку и откройте в Safari.', otherHint: 'Используйте Chrome на Android или Safari на iPhone. В меню браузера найдите установку или добавление на главный экран.', rotateTitle: 'Поверните устройство', rotateBody: 'Игра работает только в альбомной ориентации. Поверните телефон горизонтально.', appDetected: 'Приложение обнаружено. Если не удаётся войти, закройте браузер и откройте с иконки на главном экране.', troubleshootNoInstall: 'Не видите «Установить»? Обновите страницу, очистите данные сайта в настройках браузера или попробуйте режим инкогнито.', troubleshootWrongName: 'Неверное имя при установке: удалите старое приложение, очистите данные сайта и переустановите по официальной ссылке.' });
Object.assign(ru.gates.pwa.androidSteps, { s1: 'Откройте Chrome и перейдите по URL игры.', s2: 'Нажмите меню ⋮ (справа вверху) и выберите Установить приложение или Добавить на главный экран.', s3: 'Подтвердите имя Cripto Machine и нажмите Установить.', s4: 'Откройте игру с иконки на главном экране, а не из Chrome. Поверните телефон горизонтально.' });
Object.assign(ru.gates.pwa.iosSteps, { s1: 'Откройте Safari и перейдите по URL игры.', s2: 'Нажмите кнопку Поделиться (квадрат со стрелкой вверх внизу).', s3: 'Прокрутите и выберите На экран «Домой».', s4: 'Нажмите Добавить. Откройте игру с иконки и включите альбомную ориентацию.' });
Object.assign(ru.gates.update, { checkingTitle: 'Проверка обновления', checkingSubtitle: 'Проверяем наличие новой версии игры…', downloadingTitle: 'Загрузка обновления', downloadingSubtitle: 'Подготовка последних изменений…', completeTitle: 'Обновление завершено', completeSubtitle: 'Новая версия готова. Перезапустите приложение.', bootSubtitle: 'Запуск…', restart: 'Перезапустить приложение' });
Object.assign(ru.auth.login, { secureBadge: 'Безопасный доступ', heroTagline: 'ASIC-ферма, экономика в реальном времени и облачный прогресс.', heroBullet1: 'Покупайте, эволюционируйте и сливайте машины', heroBullet2: 'Энергия и ремонт каждые 24 ч', heroBullet3: 'Email или локальный режим', signIn: 'Войти', createAccount: 'Создать аккаунт', tabLogin: 'Вход', tabRegister: 'Регистрация', email: 'Email', password: 'Пароль', confirm: 'Подтвердите', emailPlaceholder: 'you@email.com', passwordPlaceholder: 'Мин. {{min}}', confirmPlaceholder: 'Повторите', submitLogin: 'Войти', submitRegister: 'Создать аккаунт', or: 'или', localMode: 'Локальный режим', footnote: 'P2E-симулятор · Не финансовый совет', firebaseHint: 'Добавьте Firebase в .env.local', accessFailed: 'Не удалось завершить вход' });
Object.assign(ru.auth.email, { emailInUse: 'Аккаунт с этим email уже существует. Войдите или используйте другой email.', invalidEmail: 'Некорректный адрес email.', weakPassword: 'Пароль должен содержать не менее {{min}} символов.', wrongCredentials: 'Неверный email или пароль.', wrongPassword: 'Неверный пароль.', tooManyRequests: 'Слишком много попыток. Подождите и попробуйте снова.', operationNotAllowed: 'Email/пароль не включён в Firebase Authentication → Sign-in method.', networkFailed: 'Нет соединения. Проверьте интернет.', generic: 'Не удалось войти с email и паролем.', invalidEmailInput: 'Введите корректный email.', passwordMin: 'Пароль должен содержать не менее {{min}} символов.', passwordsMismatch: 'Пароли не совпадают.' });
Object.assign(ru.auth.google, { popupClosed: 'Вы закрыли окно Google. Попробуйте снова.', popupBlocked: 'Браузер заблокировал всплывающее окно. Будет использовано перенаправление.', cancelledPopup: 'Вход уже выполняется. Подождите.', networkFailed: 'Нет соединения. Проверьте интернет и попробуйте снова.', unauthorizedDomain: 'Недопустимый домен. В Firebase → Authentication → Authorized domains добавьте ваш URL (localhost, .web.app, .firebaseapp.com).', operationNotAllowed: 'Google не включён. В Firebase Console → Authentication → Sign-in method включите Google.', accountExists: 'Аккаунт с этим email уже существует с другим способом входа.', permissionDenied: 'Недостаточно прав. Войдите снова или обратитесь к администратору проекта Firebase.', insufficientPermissions: 'Недостаточно прав. Проверьте авторизованные домены и активность Firestore в проекте Firebase.', generic: 'Не удалось войти через Google.' });
Object.assign(ru.auth.context, { localPlayerName: 'Локальный игрок', loadProfileFailed: 'Не удалось загрузить профиль', firebaseConfig: 'Настройте Firebase в .env.local (см. .env.example).', authConnectFailed: 'Не удалось подключиться к Firebase Auth.', firebaseNotConfigured: 'Firebase не настроен. Проверьте .env.local', sessionExpired: 'Сессия истекла. Выйдите и войдите снова с email.' });
Object.assign(ru.nav.tabs, { farm: 'Ферма', shop: 'Магазин', fusion: 'Слияние', bank: 'Банк' });
Object.assign(ru.nav, { mainAria: 'Основная навигация', profileMenu: 'Меню профиля' });
Object.assign(ru.dashboard, { balance: 'Баланс', coupons: 'Купоны', logout: 'Выйти', restartGame: '↺ Перезапустить игру', totalProduction: 'Общая добыча', energyCost: 'Стоимость энергии', activeMachines: 'Активные машины', buyFirstAsic: 'Купите свой первый ASIC' });
Object.assign(ru.farm, { emptyTitle: 'Ферма пуста', emptyDescription: 'Получите бонус в Банке и купите первую ASIC-машину в Магазине, чтобы начать майнить MCM.', title: 'Майнинг-ферма', subtitle: 'Нажмите на карточку для деталей. Оплачивайте энергию каждые 24 ч, иначе машины отключатся.', claimAll: 'Забрать всё', payEnergy: 'Оплатить энергию' });
Object.assign(ru.machine.status, { active: 'Активна', offline: 'Выключена', maintenance: 'Обслуживание', broken: 'Сломана', dirty: 'Грязная' });
Object.assign(ru.machine.card, { production: 'Добыча', energy: 'Энергия', durability: 'Прочность', firstRewardIn: 'Первая награда через ~{{hours}} ч · Нажмите на карточку', prepaidEnergy: 'Предоплаченная энергия · {{days}} дн. осталось', frozenBlizzard: 'Заморожена метелью · возобновите вручную', noEnergy: 'Нет энергии · оплачивайте каждые 24 ч', resumeMining: 'Возобновить майнинг', payEnergyButton: 'Оплатить энергию · {{cost}} MCM', repair: 'Ремонт', claimRewards: 'Забрать награды', payEnergyFirst: 'Сначала оплатите энергию', cooldown: 'Перезарядка · ~{{hours}} ч', payEnergyToTurnOn: 'Оплатите энергию для включения', payEnergyBeforeClaim: 'Оплатите энергию перед получением' });
Object.assign(ru.machine.detail, { totalProduced: 'Всего добыто', daysOperating: 'Дней в работе', netProfitPerDay: 'Чистая прибыль / день', repairPenalty: 'Штраф за ремонты', maxDurability: 'Макс. прочность', wearPerClaim: 'Износ за получение', daysUntilMaintenance: 'Дней до обслуживания', requiresRepair: 'Требуется ремонт', claimsRemaining: '~{{count}} получений ({{count}} дн.)', nextReward: 'Следующая награда', availableNow: 'Доступно сейчас', inHours: 'Через ~{{hours}} ч', prepaidEnergy: 'Предоплаченная энергия', prepaidDays: '{{days}} дн. без оплаты', repairCost: 'Стоимость ремонта', repairCostValue: '{{cost}} MCM (= 1 день добычи · каждые {{days}} дн.)', repairCycle: 'Цикл ремонта', repairCycleRemaining: '~{{days}} дн. осталось', unitId: 'ID юнита', currentDurability: 'Текущая прочность', evolution: 'Эволюция', available: 'Доступно', notAvailable: 'Недоступно', activeUnits: 'Активные юниты', fragments: 'Фрагменты', forEvolution: 'Для эволюции', evolveButton: 'Эволюционировать → {{target}}', sell: 'Продать', send: 'Отправить', resumeToSell: 'Возобновите майнинг для продажи или отправки', close: 'Закрыть', days: 'дн.' });
Object.assign(ru.machine.stats, { noEvolutionLine: 'У этого юнита нет линии эволюции', maxEvolution: 'Достигнута макс. эволюция ({{line}})', mustBeActive: 'Машина должна быть активна для эволюции', needTwoUnits: 'Нужно 2 активных {{name}} (у вас {{count}})', needFragments: 'Нужно {{required}}× {{fragment}} (у вас {{owned}})', canFuse: 'Можно слить 2× {{from}} → {{to}}', sameTierCount: 'Активных юнитов одного уровня: {{count}}/2' });
Object.assign(ru.shop, { title: 'Магазин ASIC', subtitle: 'Слейте 2 юнита + фрагменты: эволюция даёт на 5% больше, чем сумма 2 майнеров предыдущего уровня.', referralTitle: 'Реферальная программа', referralBody: 'Поделитесь ссылкой. Когда друг сделает первую покупку, вы получите 2 купона на энергию.', referralBadge: '+2 купона', copyLink: 'Копировать ссылку', linkCopied: 'Ссылка скопирована', surpriseBoxesTitle: 'Сюрприз-боксы', surpriseBoxesSubtitle: 'Каждый бокс соответствует серии и даёт 3 фрагмента. Фрагменты продвинутых эволюций реже.' });
Object.assign(ru.shop.surpriseBox, { quantity: 'Количество', quantityAria: 'Количество боксов', fragmentsTotal: '{{count}} фрагментов всего', price: 'Цена', priceBulk: 'Цена ({{qty}}×)', perUnit: '{{price}} за шт.', openBox: 'Открыть бокс', openBoxes: 'Открыть {{count}} боксов', shortfall: 'Нужно ещё {{amount}} MCM', fragmentsPerBox: '{{count}} фраг./бокс', fragmentsPerBoxLine: '{{count}} фрагментов в боксе', anyEvolution: 'Любая эволюция {{series}}', dropRates: 'Эво 1 ~{{evo1}}% · Эво 5 ~{{evo5}}%', evolveRequirement: '{{count}} фрагментов одного типа для эволюции', defaultBoxName: 'Сюрприз-бокс' });
Object.assign(ru.shop.catalog, { andromedaV0: 'Базовый майнер · эволюция +5% добычи', nebulaV1: 'AURORA · эволюция до SUPERNOVA', titanGridV1: 'NODE · промышленная сеть Gen 3', voidRunnerV1: 'SHADE · скорость пустоты Gen 4', genesisPrimeV1: 'SPARK · абсолютная элита Gen 5' });
Object.assign(ru.shop.detail, { price: 'Цена', production: 'Добыча', energy: 'Энергия', netPerDay: 'Чистый доход / день', roi: 'ROI', repair: 'Ремонт', perDay: '/день', roiDays: '~{{days}} дн.', buy: 'Купить · {{price}} MCM', insufficientBalance: 'Недостаточно средств', shortfall: 'Нужно ещё {{amount}} MCM', close: 'Закрыть', evolutionLine: 'Линия эволюции', levels: '{{count}} уровней', fusionHint: 'Слейте 2 активных юнита одного уровня + 10 фрагментов. Каждая эволюция: +5% добычи vs сумма 2 предыдущего уровня.', inShop: 'В магазине', net: 'чист.', fusionArrow: '2× → след.', fusionDown: '↓ слияние', mostPopular: 'Популярное' });
Object.assign(ru.fusion, { title: 'Эволюция машин', subtitle: 'Слейте 2 одинаковых юнита и 10 фрагментов: +5% добычи vs сумма 2 предыдущего уровня.', gen: 'Gen {{n}}', machinesCount: '{{owned}}/2 машин', fragmentsCount: '{{owned}}/{{required}} фраг.', requiresFragments: 'Требуется {{count}}× {{fragment}}', needTwoActive: 'Нужно 2 активных юнита', missingFragments: 'Не хватает {{count}} фрагментов', evolve: 'Эволюционировать', productionArrow: '{{from}} → {{to}} MCM/д · ⚡ {{energy}} MCM/д' });
Object.assign(ru.marketplace, { subtitle: 'Покупайте оборудование у других майнеров или управляйте объявлениями. Тот же формат, что в магазине: цена, доходность и статус на карточке.', comingSoonDescription: 'Торговля между игроками скоро будет доступна. Пока используйте локальный режим для теста рынка.', myListings: 'Мои объявления', myListingsSubtitle: '{{count}} ед. выставлено. Отмените, чтобы вернуть на ферму.', myListingsSubtitle_one: '{{count}} ед. выставлено. Отмените, чтобы вернуть на ферму.', onSale: 'В продаже', onSaleEmpty: 'Выставьте машину с фермы или ждите новых объявлений.', onSaleCount: '{{count}} объявлений от других игроков.', onSaleCount_one: '{{count}} объявление от другого игрока.', noOtherListings: 'Нет чужих объявлений', noOtherListingsDescription: 'Получите бонус, купите в Магазине или выставьте оборудование с Фермы.', cancelAndRecover: 'Отменить и вернуть', buy: 'Купить · {{price}} MCM', insufficientBalance: 'Недостаточно средств' });
Object.assign(ru.bank, { title: 'Банк MCM', subtitle: 'Управляйте кошельком, купонами на энергию и бонусами.', availableBalance: 'Доступный баланс', accountTitle: 'Ваш аккаунт', email: 'Email', playerId: 'ID игрока', status: 'Статус', statusActive: '● Активен', energyCoupons: 'Купоны на энергию', estimatedSavings: 'Ожидаемая экономия', savingsTrend: 'При оплате энергии', devRechargeLabel: 'Dev · Симуляция пополнения', devRechargeTitle: 'Добавить MCM', devRechargeBody: 'Симулируйте пополнение кошелька. Введите сумму или используйте быстрый пресет.', rechargePlaceholder: 'Сумма пополнения (MCM)', recharge: 'Пополнить', invalidRechargeAmount: 'Введите корректную сумму пополнения' });
Object.assign(ru.withdraw, { devLabel: 'Dev · Симуляция вывода', title: 'Вывод MCM', body: 'Минимум {{min}} MCM (${{min}} USD). Комиссия {{fee}}% за вывод. Обработка через {{delay}}.', amountPlaceholder: 'Сумма (мин. {{min}} MCM)', withdraw: 'Вывести', invalidAmount: 'Введите корректную сумму', minWithdraw: 'Минимальный вывод: {{min}} MCM (${{min}} USD)', insufficientBalance: 'Недостаточно средств', preview: 'Вы получите {{net}} MCM · комиссия {{fee}} MCM · списано {{gross}} MCM', historyTitle: 'История выводов', historyEmpty: 'Выводов пока нет', statusCompleted: 'Обработано', statusProcessing: 'Обработка…', statusPendingHours: 'Ожидание · ~{{hours}} ч', statusPendingMins: 'Ожидание · ~{{mins}} мин', feeBalance: 'Комиссия {{fee}} · Баланс: {{balance}} MCM', devDelay: '15 с (режим dev)' });
Object.assign(ru.deposit.crypto, { realRecharge: 'Реальное пополнение', title: 'Депозит криптой', sandboxWarning: 'Режим песочницы — тестовые платежи, не реальные деньги. Используйте кран NOWPayments Sandbox.', body: 'Покупайте MCM за USDT (BSC / TRC20) или Bitcoin. 1 MCM = 1 USD.', amountPlaceholder: 'Сумма в USD ({{min}}–{{max}})', createDeposit: 'Создать депозит', amountRange: 'Сумма от ${{min}} до ${{max}} USD', created: 'Депозит создан — отправьте криптоплатёж', credited: 'MCM зачислены!', pending: 'Платёж ещё ожидает подтверждения', pendingPayments: 'Ожидающие платежи', recentHistory: 'Недавняя история', verifyPayment: 'Проверить платёж', sendExact: 'Отправьте точную сумму через {{asset}} ({{network}}). MCM зачисляются автоматически после подтверждения NOWPayments (1 MCM = 1 USD).', creditedWallet: '+{{amount}} MCM зачислено на кошелёк.', amountToSend: 'Сумма к отправке ({{currency}})', payAddress: 'Адрес оплаты', payQrAlt: 'QR-код адреса оплаты', expiresIn: 'истекает через {{time}}', expired: 'Истёк', creditedStatus: 'Зачислено', copy: 'Копировать', copied: 'Скопировано в буфер' });
Object.assign(ru.deposit.crypto.assets.usdtBsc, { hint: 'Binance Smart Chain' });
Object.assign(ru.deposit.crypto.assets.usdtTrc20, { hint: 'Сеть Tron' });
Object.assign(ru.deposit.crypto.assets.btc, { hint: 'Нативная сеть' });
Object.assign(ru.deposit.crypto.status, { waiting: 'Ожидание платежа', confirming: 'Подтверждение в сети', confirmed: 'Подтверждено', sending: 'Обработка', partially_paid: 'Частичная оплата', finished: 'Завершено', failed: 'Ошибка', refunded: 'Возврат', expired: 'Истёк' });
Object.assign(ru.onboarding.profile, { welcome: 'Добро пожаловать', title: 'Заполните профиль', body: 'Перед игрой нам нужна базовая информация. Её увидите только вы в аккаунте.', nickname: 'Никнейм', nicknamePlaceholder: 'miner_42', nicknameHint: '3–16 символов, без пробелов', birthdate: 'Дата рождения', nationality: 'Национальность', selectNationality: 'Выберите…', continue: 'Перейти к игре', sessionExpired: 'Сессия истекла. Выйдите и войдите снова с email.', saveFailed: 'Не удалось сохранить профиль', saveError: 'Ошибка сохранения', errors: { nicknameRequired: 'Никнейм обязателен', nicknameFormat: '3–16 символов: буквы, цифры или _', invalidDate: 'Некорректная дата', futureDate: 'Дата не может быть в будущем', minAge: 'Вам должно быть не менее {{age}} лет', invalidBirthdate: 'Некорректная дата рождения', nationalityRequired: 'Выберите национальность', invalidNationality: 'Некорректная национальность' } });
Object.assign(ru.onboarding.tutorial, { skip: 'Пропустить', back: 'Назад', next: 'Далее', startPlaying: 'Начать игру!', progress: 'Обучение · {{current}}/{{total}}', greeting: 'Привет, {{name}}! ', firstVisit: 'Первый визит · {{area}}', understood: 'Понятно' });
Object.assign(ru.onboarding.tutorial.steps.bank, { title: 'Банк — ваш капитал', body: 'В Банке пополняйте MCM криптой (USDT или Bitcoin), чтобы купить первую машину.', tab: 'Банк' });
Object.assign(ru.onboarding.tutorial.steps.shop, { title: 'Магазин — покупка ASIC', body: 'В Магазине выберите майнер (напр. AntMiner-Alpha). Каждая машина добывает MCM в день и потребляет энергию.', tab: 'Магазин' });
Object.assign(ru.onboarding.tutorial.steps.farm, { title: 'Ферма — активный майнинг', body: 'На Ферме видны ваши машины. Каждые 24 ч забирайте награды, платите энергию купонами или MCM и ремонтируйте при снижении прочности.', tab: 'Ферма' });
Object.assign(ru.onboarding.tutorial.steps.fusion, { title: 'Слияние — эволюция', body: 'С двумя одинаковыми машинами одного уровня перейдите в Слияние, чтобы объединить их и повысить уровень с большей добычей.', tab: 'Слияние' });
Object.assign(ru.onboarding.tutorial.steps.marketplace, { title: 'Marketplace и другое', body: 'В Marketplace можно продавать машины другим игрокам. Вверху — баланс, купоны и накопленные награды.', tab: 'Marketplace' });
Object.assign(ru.onboarding.tutorial.areas.bank, { title: 'Банк — ваш капитал', body: 'Пополняйте MCM криптой (USDT BSC, TRC20 или Bitcoin) для покупки майнеров и оплаты энергии.' });
Object.assign(ru.onboarding.tutorial.areas.shop, { title: 'Магазин — покупка ASIC', body: 'Выберите майнер (напр. AntMiner-Alpha). Каждая машина добывает MCM в день и потребляет энергию.' });
Object.assign(ru.onboarding.tutorial.areas.farm, { title: 'Ферма — активный майнинг', body: 'Здесь ваши машины. Каждые 24 ч забирайте награды, платите энергию купонами или MCM и ремонтируйте при снижении прочности.' });
Object.assign(ru.onboarding.tutorial.areas.fusion, { title: 'Слияние — эволюция', body: 'С двумя одинаковыми машинами одного уровня объедините их для повышения уровня и добычи.' });
Object.assign(ru.onboarding.tutorial.areas.marketplace, { title: 'Marketplace', body: 'Продавайте машины другим игрокам или покупайте выставленное оборудование. Баланс, купоны и награды — вверху.' });
Object.assign(ru.disasters, { blizzard: { name: 'Метель', effect: 'Майнинг на паузе · энергия ×2 · возобновить вручную' }, storm: { name: 'Гроза', effect: 'Добыча −50%' }, sandstorm: { name: 'Песчаная буря', effect: 'При активации: прочность 20% · ремонт каждые 3 ч' }, tornado: { name: 'Торнадо', effect: '−30% прочности всех устройств' } });
Object.assign(ru.audio, { title: 'Аудио', menuAria: 'Меню звука', settingsAria: 'Настройки звука', masterVolume: 'Общая громкость', unmute: 'Включить звук', mute: 'Без звука', channels: { background: 'Фоновая музыка', game: 'Игровая музыка', alerts: 'Звуки оповещений' } });
Object.assign(ru.ui.common, { close: 'Закрыть', cancel: 'Отмена', copy: 'Копировать', continue: 'Продолжить', loading: 'Загрузка…', error: 'Ошибка', success: 'Успех', save: 'Сохранить', confirm: 'Подтвердить', back: 'Назад', next: 'Далее', skip: 'Пропустить', yes: 'Да', no: 'Нет', ok: 'OK', days: 'дн.', hours: 'ч', minutes: 'мин' });
Object.assign(ru.ui.aria, { close: 'Закрыть', closeModal: 'Закрыть окно', mainNav: 'Основная навигация', profileMenu: 'Меню профиля', soundMenu: 'Меню звука', uiScale: 'Размер интерфейса', decreaseUi: 'Уменьшить интерфейс', increaseUi: 'Увеличить интерфейс', farmGrid: 'Сетка фермы', fewerColumns: 'Меньше столбцов', moreColumns: 'Больше столбцов', changeGap: 'Изменить отступы' });
Object.assign(ru.ui.scale, { label: 'Размер интерфейса', decrease: 'Уменьшить интерфейс', increase: 'Увеличить интерфейс' });
Object.assign(ru.errors.firestore, { permissionDenied: 'Не удалось прочитать аккаунт. Выйдите и войдите с email и паролем. Если не помогает, обновите страницу или попробуйте другой браузер.', unauthenticated: 'Сессия истекла. Войдите снова.' });
Object.assign(ru.errors.callable, { permissionDenied: 'Недостаточно прав на сервере. Войдите снова или разверните Cloud Functions проекта.', unauthenticated: 'Недействительная сессия. Выйдите, войдите с email и паролем и попробуйте снова.', resourceExhausted: 'Слишком много действий подряд. Подождите и попробуйте снова.', insufficientPermissions: 'Недостаточно прав. Выйдите, войдите снова и проверьте развёртывание Functions.' });
Object.assign(ru.errors.server, { buySuccess: 'Успешно куплено {{machineType}}', repairSuccess: 'ASIC {{asicId}} успешно отремонтирован', energyPaid: 'Энергия успешно оплачена', rewardsClaimed: 'Награды успешно получены', accountInitialized: 'Аккаунт уже инициализирован', accountCreated: 'Аккаунт успешно создан', fusionSuccess: 'Эволюционировано 2× {{from}} → {{to}}', transferSuccess: 'Оборудование отправлено на {{email}} · комиссия {{fee}} MCM', profileSaved: 'Профиль сохранён', tutorialCompleted: 'Обучение завершено', listingPublished: 'Объявление опубликовано на Marketplace', systemSellSuccess: 'Продано системе за {{price}} MCM', listingCancelled: 'Объявление отменено · машина возвращена на ферму', purchaseComplete: 'Покупка завершена · машина добавлена на ферму', depositCreated: 'Депозит создан', alreadyCredited: 'Уже зачислено', mcmCredited: 'MCM зачислены', paymentPending: 'Платёж ожидает', withdrawRequested: 'Запрос на вывод: вы получите {{net}} MCM (комиссия {{fee}} MCM). Обработка ~{{hours}} ч.', insufficientBalance: 'Недостаточно средств', insufficientBalanceRepair: 'Недостаточно средств для ремонта', insufficientBalanceEnergy: 'Недостаточно средств для оплаты энергии', noMachinesEnergy: 'Нет машин, требующих оплаты энергии', needTwoMachines: 'Нужно 2 активные машины одного типа для слияния', invalidMachineType: 'Некорректный тип машины', userNotFound: 'Пользователь не найден', farmNotFound: 'Ферма не найдена', asicNotFound: 'ASIC не найден', mustAuthenticate: 'Требуется авторизация', resumeBeforeSell: 'Возобновите машину перед продажей', alreadyListed: 'Эта машина уже на Marketplace', cannotBuyOwn: 'Нельзя купить своё объявление', invalidPrice: 'Введите корректную цену', invalidRecipient: 'Введите корректный email получателя', cannotSendSelf: 'Нельзя отправить оборудование себе', invalidBirthdate: 'Некорректная дата рождения', futureBirthdate: 'Дата не может быть в будущем', minAge: 'Вам должно быть не менее 13 лет', invalidNationality: 'Некорректная национальность', invalidAsset: 'Некорректный актив. Используйте BTC, USDT TRC20 или USDT BSC.', depositNotFound: 'Депозит не найден', notYourDeposit: 'Не ваш депозит', invalidWithdrawAmount: 'Некорректная сумма после комиссии.', insufficientWithdraw: 'Недостаточно средств для вывода.', invalidInventory: 'Некорректный инвентарь машин', unknownMachineType: 'Неизвестный тип машины', invalidMachineStats: 'Характеристики машины вне диапазона', invalidBalance: 'Некорректный баланс', localAccountReady: 'Локальный аккаунт готов', devMcmAdded: '+{{amount}} MCM добавлено (dev)', invalidQuantity: 'Некорректное количество (0.01 – 1,000,000)', minWithdraw: 'Минимальный вывод: {{min}} MCM (${{min}} USD)', insufficientWithdrawBalance: 'Недостаточно средств для вывода', withdrawalsProcessed: 'Обработано выводов: {{count}}.', noWithdrawalsReady: 'Нет выводов для обработки.', machineRepaired: 'Машина отремонтирована', noMachinesNeedEnergy: 'Нет машин, нуждающихся в энергии', insufficientEnergyBalance: 'Недостаточно средств для энергии', blizzardOnly: 'Доступно только во время метели', machineNotFound: 'Машина не найдена', notFrozen: 'Эта машина не заморожена', repairBeforeResume: 'Отремонтируйте машину перед возобновлением', miningResumed: 'Майнинг возобновлён', payEnergyBeforeClaim: 'Оплатите энергию перед получением наград', nothingToClaim: 'Нечего получать (подождите 24 ч с последнего получения)', rewardsClaimedDev: 'Награды получены', cannotEvolveMore: 'Эта машина больше не может эволюционировать', needTwoActiveSame: 'Нужно 2 активные машины одного типа', fragmentUndetermined: 'Не удалось определить фрагмент эволюции', needFragments: 'Нужно {{required}}× {{fragment}} (у вас {{owned}})', fusedInto: 'Слито в {{type}}', cancelListingFirst: 'Отмените объявление на Marketplace перед продажей системе', machineNotInFarm: 'Машина не найдена на ферме', waitBeforeSystemSell: 'Подождите 24 ч после покупки или слияния перед продажей системе', cannotSellToSystem: 'Эту машину нельзя продать системе', listingNotFound: 'Объявление не найдено', cancelOwnOnly: 'Можно отменять только свои объявления', insufficientBuyBalance: 'Недостаточно средств', invalidRecipientEmail: 'Введите корректный email получателя', cancelBeforeSend: 'Отмените объявление на Marketplace перед отправкой', insufficientTransferFee: 'Недостаточно средств · комиссия перевода: {{fee}} MCM', feeCalcFailed: 'Не удалось рассчитать комиссию перевода', configNotFound: 'Конфигурация не найдена', boxUnavailable: 'Бокс недоступен', invalidBoxQuantity: 'Некорректное количество (1, 3, 5 или 10)', openedBox: 'Открыт {{name}}: {{summary}}', simulated24h: 'Симуляция +24 ч · {{count}} машин(ы) могут получить награду{{disaster}}', disasterActivated: '{{icon}} {{name}} активирована', noActiveDisaster: 'Нет активной катастрофы', disasterDeactivated: '{{icon}} {{name}} деактивирована', boughtMachine: 'Куплено {{machineType}}', energyPaidBlizzard: 'Энергия оплачена (×2 из-за метели){{extra}}', energyPaidExtra: ' · предоплата энергии {{days}} дн.', energyPaidDev: 'Энергия оплачена{{note}}{{extra}}', tutorialSaved: 'Обучение сохранено', cryptoProdOnly: 'Криптодепозиты доступны только в production', surpriseBoxDefault: 'Сюрприз-бокс' });
Object.assign(ru.dev, { invalidQuantity: 'Некорректное количество (0.01 – 1,000,000)', minWithdraw: 'Минимальный вывод: {{min}} MCM (${{min}} USD)', invalidAmount: 'Некорректная сумма', insufficientBalance: 'Недостаточно средств для вывода', withdrawalsProcessed: 'Обработано выводов: {{count}}.', noWithdrawalsReady: 'Нет выводов для обработки.', simulated24h: 'Симуляция +24 ч · {{count}} машин(ы) могут получить награду{{disaster}}', disasterActivated: '{{icon}} {{name}} активирована', noActiveDisaster: 'Нет активной катастрофы', disasterDeactivated: '{{icon}} {{name}} деактивирована', invalidMachineType: 'Некорректный тип машины', insufficientBalanceBuy: 'Недостаточно средств', boxUnavailable: 'Бокс недоступен', invalidBoxQuantity: 'Некорректное количество (1, 3, 5 или 10)', machineNotFound: 'Машина не найдена', configNotFound: 'Конфигурация не найдена', insufficientRepair: 'Недостаточно средств для ремонта', noMachinesNeedEnergy: 'Нет машин, нуждающихся в энергии', insufficientEnergy: 'Недостаточно средств для энергии', blizzardOnly: 'Доступно только во время метели', notFrozen: 'Эта машина не заморожена', repairBeforeResume: 'Отремонтируйте машину перед возобновлением', payEnergyBeforeClaim: 'Оплатите энергию перед получением наград', nothingToClaim: 'Нечего получать (подождите 24 ч с последнего получения)', cannotEvolveMore: 'Эта машина больше не может эволюционировать', needTwoActive: 'Нужно 2 активные машины одного типа', fragmentUndetermined: 'Не удалось определить фрагмент эволюции', cancelListingFirst: 'Отмените объявление на Marketplace перед продажей системе', machineNotInFarm: 'Машина не найдена на ферме', resumeBeforeSell: 'Возобновите машину перед продажей', waitBeforeSystemSell: 'Подождите 24 ч после покупки или слияния перед продажей системе', cannotSellToSystem: 'Эту машину нельзя продать системе', invalidPrice: 'Введите корректную цену', alreadyListed: 'Эта машина уже на Marketplace', listingNotFound: 'Объявление не найдено', cancelOwnOnly: 'Можно отменять только свои объявления', cannotBuyOwn: 'Нельзя купить своё объявление', invalidRecipient: 'Введите корректный email получателя', cannotSendSelf: 'Нельзя отправить оборудование себе', cancelBeforeSend: 'Отмените объявление на Marketplace перед отправкой', insufficientTransferFee: 'Недостаточно средств · комиссия перевода: {{fee}} MCM', feeCalcFailed: 'Не удалось рассчитать комиссию перевода', cryptoProdOnly: 'Криптодепозиты доступны только в production' });
Object.assign(ru.nationalities, { argentina: 'Аргентина', bolivia: 'Боливия', brasil: 'Бразилия', chile: 'Чили', colombia: 'Колумбия', costaRica: 'Коста-Рика', cuba: 'Куба', ecuador: 'Эквадор', elSalvador: 'Сальвадор', espana: 'Испания', estadosUnidos: 'США', guatemala: 'Гватемала', honduras: 'Гондурас', mexico: 'Мексика', nicaragua: 'Никарагуа', panama: 'Панама', paraguay: 'Парагвай', peru: 'Перу', puertoRico: 'Пуэрто-Рико', republicaDominicana: 'Доминиканская Республика', uruguay: 'Уругвай', venezuela: 'Венесуэла', alemania: 'Германия', canada: 'Канада', china: 'Китай', francia: 'Франция', india: 'Индия', italia: 'Италия', japon: 'Япония', portugal: 'Португалия', reinoUnido: 'Великобритания', otro: 'Другое' });
Object.assign(ru.fragments, { inventoryTitle: 'Инвентарь фрагментов', inventorySubtitle: 'Для каждой эволюции нужно {{count}} одного типа.', total: '{{count}} всего' });
Object.assign(ru.fragments.surpriseBox, { andromeda: { name: 'Бокс ANDROMEDA', tagline: 'Фрагменты Gen 1 · 3 в боксе' }, nebula: { name: 'Бокс NEBULA', tagline: 'Фрагменты Gen 2 · 3 в боксе' }, titangrid: { name: 'Бокс TITAN-GRID', tagline: 'Фрагменты Gen 3 · 3 в боксе' }, voidrunner: { name: 'Бокс VOID-RUNNER', tagline: 'Фрагменты Gen 4 · 3 в боксе' }, genesisprime: { name: 'Бокс GENESIS-PRIME', tagline: 'Фрагменты Gen 5 · 3 в боксе' } });
Object.assign(ru.fragments.modal, { boxesOpened: 'Открыто боксов: {{count}}', boxOpened: 'Бокс открыт', opening: 'Открытие…', obtained: 'Вы получили {{count}} фрагментов!', obtainedBulk: ' ({{boxes}} боксов × 3)', awesome: 'Отлично!' });
Object.assign(ru.modals.sell, { title: 'Продать на Marketplace', subtitle: 'Машина покидает ферму до продажи или отмены объявления.', suggestedPrice: 'Рекомендуемая цена', maxDurability: 'Макс. прочность', maxWear: 'Макс. износ', currentDurability: 'Текущая прочность', showBreakdown: 'Показать расчёт цены ▾', hideBreakdown: 'Скрыть расчёт ▴', catalogPrice: 'Цена в каталоге', evolutionTier: 'Эволюция (уровень {{tier}})', usageBonus: 'Накопленное использование', profitability: 'Доходность', condition: 'Состояние', priceRange: 'Диапазон: {{min}} – {{max}} MCM', instantSell: 'Мгновенная продажа системе', systemDiscount: 'Скидка системы', evolutionFragments: 'Фрагменты эволюции', capApplied: 'Применён лимит: макс. 85% каталога', sellToSystem: 'Продать системе · {{price}} MCM', cooldown: 'Доступно через {{hours}} (кулдаун 24 ч)', yourPrice: 'Ваша цена (Marketplace)', useSuggested: 'Использовать рекомендуемую цену', publish: 'Опубликовать на Marketplace' });
Object.assign(ru.modals.transfer, { title: 'Отправить на другой аккаунт', subtitle: 'Машина покидает ферму. Комиссия {{fee}}% от цены каталога.', transferFee: 'Комиссия перевода', catalogPrice: 'Цена в каталоге', feePercent: 'Комиссия ({{percent}}%)', yourBalance: 'Ваш баланс', recipientEmail: 'Email получателя', recipientPlaceholder: 'friend@example.com', localHint: 'Локальный режим: попробуйте {{email}} (демо-аккаунт в реестре).', insufficientFee: 'Недостаточно средств для оплаты комиссии.', send: 'Отправить · {{fee}} MCM' });
Object.assign(ru.modals.evolution, { badge: 'Эволюция', fusing: 'Слияние…', completed: 'Эволюция завершена!', unitsAndFragments: '2 юнита + фрагменты', productionBonus: 'EVO {{tier}} · +5% добычи vs 2× предыдущий', incredible: 'Невероятно!' });
Object.assign(ru.modals.surpriseBox, { boxesOpened: 'Открыто боксов: {{count}}', boxOpened: 'Бокс открыт', opening: 'Открытие…', obtained: 'Вы получили {{count}} фрагментов!', obtainedBulk: ' ({{boxes}} боксов × 3)', awesome: 'Отлично!' });
Object.assign(ru.modals.shopDetail, { price: 'Цена', production: 'Добыча', energy: 'Энергия', netPerDay: 'Чистый доход / день', roi: 'ROI', repair: 'Ремонт', buy: 'Купить · {{price}} MCM', insufficientBalance: 'Недостаточно средств', shortfall: 'Нужно ещё {{amount}} MCM', close: 'Закрыть', evolutionLine: 'Линия эволюции', levels: '{{count}} уровней', fusionHint: 'Слейте 2 активных юнита одного уровня + 10 фрагментов. Каждая эволюция: +5% добычи vs сумма 2 предыдущего уровня.', inShop: 'В магазине', mostPopular: 'Популярное' });
Object.assign(ru.farmGrid, { columns: 'Столбцы', gapCompact: 'Компактно', gapNormal: 'Обычно', gapWide: 'Широко', fewerColumns: 'Меньше столбцов', moreColumns: 'Больше столбцов', changeGap: 'Изменить отступы', ariaLabel: 'Сетка фермы' });

// Polish
const pl = JSON.parse(JSON.stringify(en));
Object.assign(pl.languageGate, { title: 'Wybierz język', body: 'Wybierz język Cripto Machine. Możesz go zmienić później w ustawieniach.', continue: 'Kontynuuj' });
Object.assign(pl.app.loading, { session: 'Ładowanie sesji…', farm: 'Ładowanie farmy…', default: 'Uruchamianie kopania…' });
Object.assign(pl.app.error, { title: 'Nie udało się załadować konta', reload: 'Powrót do logowania' });
Object.assign(pl.app, { footer: 'Cripto Machine · Transakcje weryfikowane na serwerze' });
Object.assign(pl.gates.deviceMode, { step: 'Krok 1', title: 'Jak będziesz grać?', body: 'Wybierz typ urządzenia, aby dostosować interfejs. Możesz to zmienić później na ekranie logowania.', continue: 'Kontynuuj', toggleLabel: 'Typ urządzenia' });
Object.assign(pl.gates.deviceMode.tablet, { hint: 'Duży ekran, pełny interfejs', hintShort: 'Obecny interfejs' });
Object.assign(pl.gates.deviceMode.smartphone, { hint: 'Kompaktowy UI, dolna nawigacja', hintShort: 'Kompaktowy UI' });
Object.assign(pl.gates.performance, { label: 'Wydajność grafiki' });
Object.assign(pl.gates.performance.normal, { label: 'Normalna', hint: 'Pełne efekty' });
Object.assign(pl.gates.performance.low, { label: 'Niska', hint: 'Płynniej na słabszych telefonach' });
Object.assign(pl.gates.pwa, { step: 'Krok 2 — Instalacja', desktopTitle: 'Tylko mobile', desktopBody: 'Cripto Machine jest przeznaczony na telefon lub tablet. Otwórz ten adres na urządzeniu i zainstaluj według instrukcji Android lub iPhone.', installTitle: 'Zainstaluj grę', installBody: 'Cripto Machine działa jak aplikacja na telefonie. Zainstaluj raz; potem otwieraj z ikony na ekranie głównym w trybie pełnoekranowym i poziomym.', installNative: 'Zainstaluj skrót', installIos: 'Dodaj skrót (Safari)', installing: 'Instalowanie…', installSubNative: 'Dotknij, aby dodać ikonę na ekran główny', installSubIos: 'Postępuj według kroków Safari poniżej', installSubAndroid: 'Menu ⋮ → Zainstaluj aplikację', androidTitle: 'Android — Chrome', iosTitle: 'iPhone / iPad — Safari', iosSafariWarning: 'Na iPhone instalacja działa tylko w Safari. Jeśli używasz Chrome, skopiuj link i otwórz w Safari.', otherHint: 'Użyj Chrome na Androidzie lub Safari na iPhone. W menu przeglądarki znajdź instalację lub dodanie do ekranu głównego.', rotateTitle: 'Obróć urządzenie', rotateBody: 'Gra działa tylko w orientacji poziomej. Ustaw telefon poziomo.', appDetected: 'Wykryto aplikację. Jeśli nie możesz wejść do gry, zamknij przeglądarkę i otwórz z ikony na ekranie głównym.', troubleshootNoInstall: 'Nie widzisz „Zainstaluj”? Odśwież stronę, wyczyść dane witryny w ustawieniach przeglądarki lub spróbuj trybu incognito.', troubleshootWrongName: 'Zła nazwa przy instalacji: odinstaluj starą aplikację, wyczyść dane witryny i zainstaluj ponownie z oficjalnego linku.' });
Object.assign(pl.gates.pwa.androidSteps, { s1: 'Otwórz Chrome i przejdź pod adres gry.', s2: 'Dotknij menu ⋮ (prawy górny róg) i wybierz Zainstaluj aplikację lub Dodaj do ekranu głównego.', s3: 'Potwierdź nazwę Cripto Machine i dotknij Zainstaluj.', s4: 'Otwórz grę z ikony na ekranie głównym, nie z Chrome. Obróć telefon poziomo.' });
Object.assign(pl.gates.pwa.iosSteps, { s1: 'Otwórz Safari i przejdź pod adres gry.', s2: 'Dotknij przycisku Udostępnij (kwadrat ze strzałką w górę na dole).', s3: 'Przewiń i wybierz Dodaj do ekranu początkowego.', s4: 'Dotknij Dodaj. Otwórz grę z ikony i ustaw orientację poziomą.' });
Object.assign(pl.gates.update, { checkingTitle: 'Sprawdzanie aktualizacji', checkingSubtitle: 'Sprawdzanie, czy jest nowa wersja gry…', downloadingTitle: 'Pobieranie aktualizacji', downloadingSubtitle: 'Przygotowywanie najnowszych zmian…', completeTitle: 'Aktualizacja zakończona', completeSubtitle: 'Nowa wersja jest gotowa. Uruchom ponownie aplikację.', bootSubtitle: 'Uruchamianie…', restart: 'Uruchom ponownie aplikację' });
Object.assign(pl.auth.login, { secureBadge: 'Bezpieczny dostęp', heroTagline: 'Farma ASIC, ekonomia w czasie rzeczywistym i postęp w chmurze.', heroBullet1: 'Kupuj, ewoluuj i łącz maszyny', heroBullet2: 'Energia i naprawa co 24 h', heroBullet3: 'Email lub tryb lokalny', signIn: 'Zaloguj się', createAccount: 'Utwórz konto', tabLogin: 'Wejdź', tabRegister: 'Rejestracja', email: 'Email', password: 'Hasło', confirm: 'Potwierdź', emailPlaceholder: 'you@email.com', passwordPlaceholder: 'Min. {{min}}', confirmPlaceholder: 'Powtórz', submitLogin: 'Wejdź', submitRegister: 'Utwórz konto', or: 'lub', localMode: 'Tryb lokalny', footnote: 'Symulator P2E · To nie jest porada finansowa', firebaseHint: 'Dodaj Firebase w .env.local', accessFailed: 'Nie udało się zakończyć logowania' });
Object.assign(pl.auth.email, { emailInUse: 'Konto z tym adresem email już istnieje. Zaloguj się lub użyj innego emaila.', invalidEmail: 'Adres email jest nieprawidłowy.', weakPassword: 'Hasło musi mieć co najmniej {{min}} znaków.', wrongCredentials: 'Nieprawidłowy email lub hasło.', wrongPassword: 'Nieprawidłowe hasło.', tooManyRequests: 'Zbyt wiele prób. Poczekaj chwilę i spróbuj ponownie.', operationNotAllowed: 'Email/hasło nie jest włączone w Firebase Authentication → Sign-in method.', networkFailed: 'Brak połączenia. Sprawdź internet.', generic: 'Nie udało się zalogować emailem i hasłem.', invalidEmailInput: 'Wprowadź prawidłowy email.', passwordMin: 'Hasło musi mieć co najmniej {{min}} znaków.', passwordsMismatch: 'Hasła nie pasują do siebie.' });
Object.assign(pl.auth.google, { popupClosed: 'Zamknąłeś okno Google. Spróbuj ponownie.', popupBlocked: 'Przeglądarka zablokowała wyskakujące okno. Zostanie użyte przekierowanie.', cancelledPopup: 'Logowanie jest już w toku. Poczekaj chwilę.', networkFailed: 'Brak połączenia. Sprawdź internet i spróbuj ponownie.', unauthorizedDomain: 'Nieautoryzowana domena. W Firebase → Authentication → Authorized domains dodaj swój URL (localhost, .web.app, .firebaseapp.com).', operationNotAllowed: 'Google nie jest włączone. W Firebase Console → Authentication → Sign-in method włącz Google.', accountExists: 'Konto z tym emailem już istnieje z inną metodą logowania.', permissionDenied: 'Niewystarczające uprawnienia. Zaloguj się ponownie lub skontaktuj się z administratorem projektu Firebase.', insufficientPermissions: 'Niewystarczające uprawnienia. Sprawdź autoryzowane domeny i czy Firestore jest aktywny w projekcie Firebase.', generic: 'Nie udało się zalogować przez Google.' });
Object.assign(pl.auth.context, { localPlayerName: 'Gracz lokalny', loadProfileFailed: 'Nie udało się załadować profilu', firebaseConfig: 'Skonfiguruj Firebase w .env.local (zob. .env.example).', authConnectFailed: 'Nie udało się połączyć z Firebase Auth.', firebaseNotConfigured: 'Firebase nie jest skonfigurowany. Sprawdź .env.local', sessionExpired: 'Sesja wygasła. Wyloguj się i zaloguj ponownie emailem.' });
Object.assign(pl.nav.tabs, { farm: 'Farma', shop: 'Sklep', fusion: 'Fuzja', bank: 'Bank' });
Object.assign(pl.nav, { mainAria: 'Główna nawigacja', profileMenu: 'Menu profilu' });
Object.assign(pl.dashboard, { balance: 'Saldo', coupons: 'Kupony', logout: 'Wyloguj', restartGame: '↺ Uruchom grę ponownie', totalProduction: 'Całkowita produkcja', energyCost: 'Koszt energii', activeMachines: 'Aktywne maszyny', buyFirstAsic: 'Kup swój pierwszy ASIC' });
Object.assign(pl.farm, { emptyTitle: 'Twoja farma jest pusta', emptyDescription: 'Odbierz bonus w Banku i kup pierwszą maszynę ASIC w Sklepie, aby zacząć kopać MCM.', title: 'Farma wydobywcza', subtitle: 'Dotknij karty, aby zobaczyć szczegóły. Płać energię co 24 h, inaczej maszyny się wyłączą.', claimAll: 'Odbierz wszystko', payEnergy: 'Zapłać energię' });
Object.assign(pl.machine.status, { active: 'Aktywna', offline: 'Wyłączona', maintenance: 'Konserwacja', broken: 'Uszkodzona', dirty: 'Brudna' });
Object.assign(pl.machine.card, { production: 'Produkcja', energy: 'Energia', durability: 'Trwałość', firstRewardIn: 'Pierwsza nagroda za ~{{hours}} h · Dotknij karty', prepaidEnergy: 'Przedpłacona energia · {{days}} dni pozostało', frozenBlizzard: 'Zamrożona przez zamieć · wznów ręcznie', noEnergy: 'Brak energii · płać co 24 h, aby kontynuować', resumeMining: 'Wznów kopanie', payEnergyButton: 'Zapłać energię · {{cost}} MCM', repair: 'Napraw', claimRewards: 'Odbierz nagrody', payEnergyFirst: 'Najpierw zapłać energię', cooldown: 'Odnowienie · ~{{hours}} h', payEnergyToTurnOn: 'Zapłać energię, aby włączyć', payEnergyBeforeClaim: 'Zapłać energię przed odbiorem' });
Object.assign(pl.machine.detail, { totalProduced: 'Łączna produkcja', daysOperating: 'Dni pracy', netProfitPerDay: 'Zysk netto / dzień', repairPenalty: 'Kara za naprawy', maxDurability: 'Maks. trwałość', wearPerClaim: 'Zużycie na odbiór', daysUntilMaintenance: 'Dni do konserwacji', requiresRepair: 'Wymaga naprawy', claimsRemaining: '~{{count}} odbiorów ({{count}} dni)', nextReward: 'Następna nagroda', availableNow: 'Dostępne teraz', inHours: 'Za ~{{hours}} h', prepaidEnergy: 'Przedpłacona energia', prepaidDays: '{{days}} dni bez płatności', repairCost: 'Koszt naprawy', repairCostValue: '{{cost}} MCM (= 1 dzień produkcji · co {{days}} dni)', repairCycle: 'Cykl naprawy', repairCycleRemaining: '~{{days}} dni pozostało', unitId: 'ID jednostki', currentDurability: 'Aktualna trwałość', evolution: 'Ewolucja', available: 'Dostępne', notAvailable: 'Niedostępne', activeUnits: 'Aktywne jednostki', fragments: 'Fragmenty', forEvolution: 'Do ewolucji', evolveButton: 'Ewoluuj → {{target}}', sell: 'Sprzedaj', send: 'Wyślij', resumeToSell: 'Wznów kopanie, aby sprzedać lub wysłać', close: 'Zamknij', days: 'dni' });
Object.assign(pl.machine.stats, { noEvolutionLine: 'Ta jednostka nie ma linii ewolucji', maxEvolution: 'Osiągnięto maks. ewolucję ({{line}})', mustBeActive: 'Maszyna musi być aktywna, aby ewoluować', needTwoUnits: 'Potrzebujesz 2 aktywnych {{name}} (masz {{count}})', needFragments: 'Potrzebujesz {{required}}× {{fragment}} (masz {{owned}})', canFuse: 'Możesz połączyć 2× {{from}} → {{to}}', sameTierCount: 'Aktywne jednostki tego samego poziomu: {{count}}/2' });
Object.assign(pl.shop, { title: 'Sklep ASIC', subtitle: 'Połącz 2 jednostki + fragmenty: ewolucja daje 5% więcej niż suma 2 koparek poprzedniego poziomu.', referralTitle: 'Program polecający', referralBody: 'Udostępnij link. Gdy znajomy dokona pierwszego zakupu, otrzymasz 2 kupony energii.', referralBadge: '+2 kupony', copyLink: 'Kopiuj link', linkCopied: 'Link skopiowany', surpriseBoxesTitle: 'Pudełka niespodzianki', surpriseBoxesSubtitle: 'Każde pudełko odpowiada serii i daje 3 fragmenty. Fragmenty zaawansowanych ewolucji są rzadsze.' });
Object.assign(pl.shop.surpriseBox, { quantity: 'Ilość', quantityAria: 'Ilość pudełek', fragmentsTotal: '{{count}} fragmentów łącznie', price: 'Cena', priceBulk: 'Cena ({{qty}}×)', perUnit: '{{price}} za szt.', openBox: 'Otwórz pudełko', openBoxes: 'Otwórz {{count}} pudełek', shortfall: 'Brakuje {{amount}} MCM', fragmentsPerBox: '{{count}} frag./pudełko', fragmentsPerBoxLine: '{{count}} fragmentów na pudełko', anyEvolution: 'Dowolna ewolucja {{series}}', dropRates: 'Ewo 1 ~{{evo1}}% · Ewo 5 ~{{evo5}}%', evolveRequirement: '{{count}} fragmentów tego samego typu do ewolucji', defaultBoxName: 'Pudełko niespodzianka' });
Object.assign(pl.shop.catalog, { andromedaV0: 'Koparka bazowa · ewolucja +5% produkcji', nebulaV1: 'AURORA · ewolucja do SUPERNOVA', titanGridV1: 'NODE · sieć przemysłowa Gen 3', voidRunnerV1: 'SHADE · prędkość pustki Gen 4', genesisPrimeV1: 'SPARK · absolutna elita Gen 5' });
Object.assign(pl.shop.detail, { price: 'Cena', production: 'Produkcja', energy: 'Energia', netPerDay: 'Zysk netto / dzień', roi: 'ROI', repair: 'Naprawa', perDay: '/dzień', roiDays: '~{{days}} dni', buy: 'Kup · {{price}} MCM', insufficientBalance: 'Niewystarczające saldo', shortfall: 'Brakuje {{amount}} MCM', close: 'Zamknij', evolutionLine: 'Linia ewolucji', levels: '{{count}} poziomów', fusionHint: 'Połącz 2 aktywne jednostki tego samego poziomu + 10 fragmentów. Każda ewolucja: +5% produkcji vs suma 2 poprzedniego poziomu.', inShop: 'W sklepie', net: 'netto', fusionArrow: '2× → nast.', fusionDown: '↓ fuzja', mostPopular: 'Najpopularniejsze' });
Object.assign(pl.fusion, { title: 'Ewolucja maszyn', subtitle: 'Połącz 2 identyczne jednostki i 10 fragmentów: +5% produkcji vs suma 2 poprzedniego poziomu.', gen: 'Gen {{n}}', machinesCount: '{{owned}}/2 maszyn', fragmentsCount: '{{owned}}/{{required}} frag.', requiresFragments: 'Wymaga {{count}}× {{fragment}}', needTwoActive: 'Potrzeba 2 aktywnych jednostek', missingFragments: 'Brakuje {{count}} fragmentów', evolve: 'Ewoluuj', productionArrow: '{{from}} → {{to}} MCM/d · ⚡ {{energy}} MCM/d' });
Object.assign(pl.marketplace, { subtitle: 'Kupuj sprzęt od innych górników lub zarządzaj ogłoszeniami. Ten sam format co w sklepie: cena, rentowność i status na karcie.', comingSoonDescription: 'Handel między graczami będzie wkrótce dostępny. Na razie użyj trybu lokalnego, aby przetestować rynek.', myListings: 'Moje ogłoszenia', myListingsSubtitle: '{{count}} sprzętu wystawionego. Anuluj, aby zwrócić na farmę.', myListingsSubtitle_one: '{{count}} sprzętu wystawionego. Anuluj, aby zwrócić na farmę.', onSale: 'Na sprzedaż', onSaleEmpty: 'Wystaw maszynę z farmy lub czekaj na nowe ogłoszenia.', onSaleCount: '{{count}} ogłoszeń od innych graczy.', onSaleCount_one: '{{count}} ogłoszenie od innego gracza.', noOtherListings: 'Brak innych ogłoszeń', noOtherListingsDescription: 'Odbierz bonus, kup w Sklepie lub wystaw sprzęt z Farmy.', cancelAndRecover: 'Anuluj i odzyskaj', buy: 'Kup · {{price}} MCM', insufficientBalance: 'Niewystarczające saldo' });
Object.assign(pl.bank, { title: 'Bank MCM', subtitle: 'Zarządzaj portfelem, kuponami energii i bonusami.', availableBalance: 'Dostępne saldo', accountTitle: 'Twoje konto', email: 'Email', playerId: 'ID gracza', status: 'Status', statusActive: '● Aktywny', energyCoupons: 'Kupony energii', estimatedSavings: 'Szacowane oszczędności', savingsTrend: 'Przy płatności energii', devRechargeLabel: 'Dev · Symulowane doładowanie', devRechargeTitle: 'Dodaj MCM', devRechargeBody: 'Symuluj doładowanie portfela. Wpisz kwotę lub użyj szybkiego presetu.', rechargePlaceholder: 'Kwota doładowania (MCM)', recharge: 'Doładuj', invalidRechargeAmount: 'Wprowadź prawidłową kwotę doładowania' });
Object.assign(pl.withdraw, { devLabel: 'Dev · Symulowana wypłata', title: 'Wypłać MCM', body: 'Minimum {{min}} MCM (${{min}} USD). Opłata {{fee}}% za wypłatę. Przetwarzanie po {{delay}}.', amountPlaceholder: 'Kwota (min. {{min}} MCM)', withdraw: 'Wypłać', invalidAmount: 'Wprowadź prawidłową kwotę', minWithdraw: 'Minimalna wypłata: {{min}} MCM (${{min}} USD)', insufficientBalance: 'Niewystarczające saldo', preview: 'Otrzymasz {{net}} MCM · opłata {{fee}} MCM · łącznie pobrane {{gross}} MCM', historyTitle: 'Historia wypłat', historyEmpty: 'Brak zarejestrowanych wypłat', statusCompleted: 'Przetworzono', statusProcessing: 'Przetwarzanie…', statusPendingHours: 'Oczekuje · ~{{hours}} h', statusPendingMins: 'Oczekuje · ~{{mins}} min', feeBalance: 'Opłata {{fee}} · Saldo: {{balance}} MCM', devDelay: '15 s (tryb dev)' });
Object.assign(pl.deposit.crypto, { realRecharge: 'Prawdziwe doładowanie', title: 'Wpłata kryptowalutą', sandboxWarning: 'Tryb sandbox — płatności testowe, bez prawdziwych pieniędzy. Użyj kranu NOWPayments Sandbox.', body: 'Kup MCM za USDT (BSC / TRC20) lub Bitcoin. 1 MCM = 1 USD.', amountPlaceholder: 'Kwota USD ({{min}}–{{max}})', createDeposit: 'Utwórz wpłatę', amountRange: 'Kwota między ${{min}} a ${{max}} USD', created: 'Wpłata utworzona — wyślij płatność krypto', credited: 'MCM zaksięgowane!', pending: 'Płatność nadal oczekuje na potwierdzenie', pendingPayments: 'Oczekujące płatności', recentHistory: 'Ostatnia historia', verifyPayment: 'Zweryfikuj płatność', sendExact: 'Wyślij dokładnie wskazaną kwotę przez {{asset}} ({{network}}). MCM są księgowane automatycznie po potwierdzeniu przez NOWPayments (1 MCM = 1 USD).', creditedWallet: '+{{amount}} MCM zaksięgowane na portfelu.', amountToSend: 'Kwota do wysłania ({{currency}})', payAddress: 'Adres płatności', payQrAlt: 'QR kod adresu płatności', expiresIn: 'wygasa za {{time}}', expired: 'Wygasło', creditedStatus: 'Zaksięgowano', copy: 'Kopiuj', copied: 'Skopiowano do schowka' });
Object.assign(pl.deposit.crypto.assets.usdtBsc, { hint: 'Binance Smart Chain' });
Object.assign(pl.deposit.crypto.assets.usdtTrc20, { hint: 'Sieć Tron' });
Object.assign(pl.deposit.crypto.assets.btc, { hint: 'Sieć natywna' });
Object.assign(pl.deposit.crypto.status, { waiting: 'Oczekiwanie na płatność', confirming: 'Potwierdzanie w sieci', confirmed: 'Potwierdzono', sending: 'Przetwarzanie', partially_paid: 'Częściowo opłacono', finished: 'Zakończono', failed: 'Niepowodzenie', refunded: 'Zwrócono', expired: 'Wygasło' });
Object.assign(pl.onboarding.profile, { welcome: 'Witaj', title: 'Uzupełnij profil', body: 'Przed grą potrzebujemy podstawowych informacji. Zobaczysz je tylko Ty na swoim koncie.', nickname: 'Nick', nicknamePlaceholder: 'miner_42', nicknameHint: '3–16 znaków, bez spacji', birthdate: 'Data urodzenia', nationality: 'Narodowość', selectNationality: 'Wybierz…', continue: 'Przejdź do gry', sessionExpired: 'Sesja wygasła. Wyloguj się i zaloguj ponownie emailem.', saveFailed: 'Nie udało się zapisać profilu', saveError: 'Błąd zapisu', errors: { nicknameRequired: 'Nick jest wymagany', nicknameFormat: '3–16 znaków: litery, cyfry lub _', invalidDate: 'Nieprawidłowa data', futureDate: 'Data nie może być w przyszłości', minAge: 'Musisz mieć co najmniej {{age}} lat', invalidBirthdate: 'Nieprawidłowa data urodzenia', nationalityRequired: 'Wybierz narodowość', invalidNationality: 'Nieprawidłowa narodowość' } });
Object.assign(pl.onboarding.tutorial, { skip: 'Pomiń', back: 'Wstecz', next: 'Dalej', startPlaying: 'Zacznij grać!', progress: 'Samouczek · {{current}}/{{total}}', greeting: 'Cześć, {{name}}! ', firstVisit: 'Pierwsza wizyta · {{area}}', understood: 'Rozumiem' });
Object.assign(pl.onboarding.tutorial.steps.bank, { title: 'Bank — twój kapitał', body: 'W Banku doładuj MCM kryptowalutą (USDT lub Bitcoin), aby kupić pierwszą maszynę.', tab: 'Bank' });
Object.assign(pl.onboarding.tutorial.steps.shop, { title: 'Sklep — kup ASIC', body: 'W Sklepie wybierz koparkę (np. AntMiner-Alpha). Każda maszyna produkuje MCM dziennie i zużywa energię.', tab: 'Sklep' });
Object.assign(pl.onboarding.tutorial.steps.farm, { title: 'Farma — aktywne kopanie', body: 'Na Farmie widzisz swoje maszyny. Co 24 h odbieraj nagrody, płać energię kuponami lub MCM i naprawiaj przy spadku trwałości.', tab: 'Farma' });
Object.assign(pl.onboarding.tutorial.steps.fusion, { title: 'Fuzja — ewolucja', body: 'Z dwoma identycznymi maszynami tego samego poziomu przejdź do Fuzji, aby je połączyć i zwiększyć poziom z większą produkcją.', tab: 'Fuzja' });
Object.assign(pl.onboarding.tutorial.steps.marketplace, { title: 'Marketplace i więcej', body: 'W Marketplace możesz sprzedawać maszyny innym graczom. U góry widzisz saldo, kupony i nagromadzone nagrody.', tab: 'Marketplace' });
Object.assign(pl.onboarding.tutorial.areas.bank, { title: 'Bank — twój kapitał', body: 'Doładuj MCM kryptowalutą (USDT BSC, TRC20 lub Bitcoin), aby kupować koparki i płacić energię.' });
Object.assign(pl.onboarding.tutorial.areas.shop, { title: 'Sklep — kup ASIC', body: 'Wybierz koparkę (np. AntMiner-Alpha). Każda maszyna produkuje MCM dziennie i zużywa energię.' });
Object.assign(pl.onboarding.tutorial.areas.farm, { title: 'Farma — aktywne kopanie', body: 'Tutaj widzisz swoje maszyny. Co 24 h odbieraj nagrody, płać energię kuponami lub MCM i naprawiaj przy spadku trwałości.' });
Object.assign(pl.onboarding.tutorial.areas.fusion, { title: 'Fuzja — ewolucja', body: 'Z dwoma identycznymi maszynami tego samego poziomu połącz je, aby zwiększyć poziom i produkcję.' });
Object.assign(pl.onboarding.tutorial.areas.marketplace, { title: 'Marketplace', body: 'Sprzedawaj maszyny innym graczom lub kupuj wystawiony sprzęt. Saldo, kupony i nagrody są u góry.' });
Object.assign(pl.disasters, { blizzard: { name: 'Zamieć', effect: 'Kopanie wstrzymane · energia ×2 · wznów ręcznie' }, storm: { name: 'Burza', effect: 'Produkcja −50%' }, sandstorm: { name: 'Burza piaskowa', effect: 'Po aktywacji: trwałość 20% · naprawa co 3 h' }, tornado: { name: 'Tornado', effect: '−30% trwałości wszystkich urządzeń' } });
Object.assign(pl.audio, { title: 'Audio', menuAria: 'Menu dźwięku', settingsAria: 'Ustawienia audio', masterVolume: 'Głośność ogólna', unmute: 'Włącz dźwięk', mute: 'Wycisz', channels: { background: 'Muzyka w tle', game: 'Muzyka gry', alerts: 'Dźwięki alertów' } });
Object.assign(pl.ui.common, { close: 'Zamknij', cancel: 'Anuluj', copy: 'Kopiuj', continue: 'Kontynuuj', loading: 'Ładowanie…', error: 'Błąd', success: 'Sukces', save: 'Zapisz', confirm: 'Potwierdź', back: 'Wstecz', next: 'Dalej', skip: 'Pomiń', yes: 'Tak', no: 'Nie', ok: 'OK', days: 'dni', hours: 'godz.', minutes: 'min' });
Object.assign(pl.ui.aria, { close: 'Zamknij', closeModal: 'Zamknij okno', mainNav: 'Główna nawigacja', profileMenu: 'Menu profilu', soundMenu: 'Menu dźwięku', uiScale: 'Rozmiar interfejsu', decreaseUi: 'Zmniejsz interfejs', increaseUi: 'Powiększ interfejs', farmGrid: 'Siatka farmy', fewerColumns: 'Mniej kolumn', moreColumns: 'Więcej kolumn', changeGap: 'Zmień odstępy' });
Object.assign(pl.ui.scale, { label: 'Rozmiar interfejsu', decrease: 'Zmniejsz interfejs', increase: 'Powiększ interfejs' });
Object.assign(pl.errors.firestore, { permissionDenied: 'Nie udało się odczytać konta. Wyloguj się i zaloguj ponownie emailem i hasłem. Jeśli nadal nie działa, odśwież stronę lub spróbuj innej przeglądarki.', unauthenticated: 'Sesja wygasła. Zaloguj się ponownie.' });
Object.assign(pl.errors.callable, { permissionDenied: 'Niewystarczające uprawnienia serwera. Zaloguj się ponownie lub wdróż Cloud Functions projektu.', unauthenticated: 'Nieprawidłowa sesja. Wyloguj się, zaloguj ponownie emailem i hasłem i spróbuj ponownie.', resourceExhausted: 'Zbyt wiele działań pod rząd. Poczekaj chwilę i spróbuj ponownie.', insufficientPermissions: 'Niewystarczające uprawnienia. Wyloguj się, zaloguj ponownie i sprawdź, czy Functions są wdrożone.' });
Object.assign(pl.errors.server, { buySuccess: 'Pomyślnie kupiono {{machineType}}', repairSuccess: 'ASIC {{asicId}} naprawiono pomyślnie', energyPaid: 'Koszty energii opłacone pomyślnie', rewardsClaimed: 'Nagrody odebrane pomyślnie', accountInitialized: 'Konto już zainicjowane', accountCreated: 'Konto utworzone pomyślnie', fusionSuccess: 'Ewoluowano 2× {{from}} → {{to}}', transferSuccess: 'Sprzęt wysłano do {{email}} · opłata {{fee}} MCM', profileSaved: 'Profil zapisany', tutorialCompleted: 'Samouczek ukończony', listingPublished: 'Ogłoszenie opublikowane na Marketplace', systemSellSuccess: 'Sprzedano systemowi za {{price}} MCM', listingCancelled: 'Ogłoszenie anulowane · maszyna zwrócona na farmę', purchaseComplete: 'Zakup zakończony · maszyna dodana na farmę', depositCreated: 'Wpłata utworzona', alreadyCredited: 'Już zaksięgowano', mcmCredited: 'MCM zaksięgowane', paymentPending: 'Płatność oczekuje', withdrawRequested: 'Wypłata zgłoszona: otrzymasz {{net}} MCM (opłata {{fee}} MCM). Przetwarzanie ~{{hours}} h.', insufficientBalance: 'Niewystarczające saldo', insufficientBalanceRepair: 'Niewystarczające saldo na naprawę', insufficientBalanceEnergy: 'Niewystarczające saldo na energię', noMachinesEnergy: 'Żadna maszyna nie wymaga płatności energii', needTwoMachines: 'Potrzeba 2 aktywnych maszyn tego samego typu do fuzji', invalidMachineType: 'Nieprawidłowy typ maszyny', userNotFound: 'Nie znaleziono użytkownika', farmNotFound: 'Nie znaleziono farmy', asicNotFound: 'Nie znaleziono ASIC', mustAuthenticate: 'Wymagane uwierzytelnienie', resumeBeforeSell: 'Wznów maszynę przed sprzedażą', alreadyListed: 'Ta maszyna jest już na Marketplace', cannotBuyOwn: 'Nie możesz kupić własnego ogłoszenia', invalidPrice: 'Wprowadź prawidłową cenę', invalidRecipient: 'Wprowadź prawidłowy email odbiorcy', cannotSendSelf: 'Nie możesz wysłać sprzętu do siebie', invalidBirthdate: 'Nieprawidłowa data urodzenia', futureBirthdate: 'Data nie może być w przyszłości', minAge: 'Musisz mieć co najmniej 13 lat', invalidNationality: 'Nieprawidłowa narodowość', invalidAsset: 'Nieprawidłowy aktyw. Użyj BTC, USDT TRC20 lub USDT BSC.', depositNotFound: 'Nie znaleziono wpłaty', notYourDeposit: 'To nie twoja wpłata', invalidWithdrawAmount: 'Nieprawidłowa kwota netto po opłacie.', insufficientWithdraw: 'Niewystarczające saldo na wypłatę.', invalidInventory: 'Nieprawidłowy inwentarz maszyn', unknownMachineType: 'Nierozpoznany typ maszyny', invalidMachineStats: 'Statystyki maszyny poza zakresem', invalidBalance: 'Nieprawidłowe saldo', localAccountReady: 'Konto lokalne gotowe', devMcmAdded: '+{{amount}} MCM dodano (dev)', invalidQuantity: 'Nieprawidłowa ilość (0.01 – 1,000,000)', minWithdraw: 'Minimalna wypłata: {{min}} MCM (${{min}} USD)', insufficientWithdrawBalance: 'Niewystarczające saldo na wypłatę', withdrawalsProcessed: 'Przetworzono {{count}} wypłat(y).', noWithdrawalsReady: 'Brak wypłat do przetworzenia.', machineRepaired: 'Maszyna naprawiona', noMachinesNeedEnergy: 'Żadna maszyna nie potrzebuje energii', insufficientEnergyBalance: 'Niewystarczające saldo na energię', blizzardOnly: 'Dostępne tylko podczas zamieci', machineNotFound: 'Nie znaleziono maszyny', notFrozen: 'Ta maszyna nie jest zamrożona', repairBeforeResume: 'Napraw maszynę przed wznowieniem', miningResumed: 'Kopanie wznowione', payEnergyBeforeClaim: 'Zapłać energię przed odbiorem nagród', nothingToClaim: 'Nic do odebrania (poczekaj 24 h od ostatniego odbioru)', rewardsClaimedDev: 'Nagrody odebrane', cannotEvolveMore: 'Ta maszyna nie może już ewoluować', needTwoActiveSame: 'Potrzeba 2 aktywnych maszyn tego samego typu', fragmentUndetermined: 'Nie udało się określić fragmentu ewolucji', needFragments: 'Potrzebujesz {{required}}× {{fragment}} (masz {{owned}})', fusedInto: 'Połączono w {{type}}', cancelListingFirst: 'Anuluj ogłoszenie na Marketplace przed sprzedażą systemowi', machineNotInFarm: 'Nie znaleziono maszyny na farmie', waitBeforeSystemSell: 'Poczekaj 24 h po zakupie lub fuzji przed sprzedażą systemowi', cannotSellToSystem: 'Tej maszyny nie można sprzedać systemowi', listingNotFound: 'Nie znaleziono ogłoszenia', cancelOwnOnly: 'Możesz anulować tylko własne ogłoszenia', insufficientBuyBalance: 'Niewystarczające saldo', invalidRecipientEmail: 'Wprowadź prawidłowy email odbiorcy', cancelBeforeSend: 'Anuluj ogłoszenie na Marketplace przed wysłaniem', insufficientTransferFee: 'Niewystarczające saldo · opłata transferu: {{fee}} MCM', feeCalcFailed: 'Nie udało się obliczyć opłaty transferu', configNotFound: 'Nie znaleziono konfiguracji', boxUnavailable: 'Pudełko niedostępne', invalidBoxQuantity: 'Nieprawidłowa ilość (1, 3, 5 lub 10)', openedBox: 'Otwarto {{name}}: {{summary}}', simulated24h: 'Symulacja +24 h · {{count}} maszyn(y) może odebrać{{disaster}}', disasterActivated: '{{icon}} {{name}} aktywowana', noActiveDisaster: 'Brak aktywnej katastrofy', disasterDeactivated: '{{icon}} {{name}} dezaktywowana', boughtMachine: 'Kupiono {{machineType}}', energyPaidBlizzard: 'Energia opłacona (×2 z powodu zamieci){{extra}}', energyPaidExtra: ' · przedpłata energii {{days}} dni', energyPaidDev: 'Energia opłacona{{note}}{{extra}}', tutorialSaved: 'Samouczek zapisany', cryptoProdOnly: 'Wpłaty krypto dostępne tylko w produkcji', surpriseBoxDefault: 'Pudełko niespodzianka' });
Object.assign(pl.dev, { invalidQuantity: 'Nieprawidłowa ilość (0.01 – 1,000,000)', minWithdraw: 'Minimalna wypłata: {{min}} MCM (${{min}} USD)', invalidAmount: 'Nieprawidłowa kwota', insufficientBalance: 'Niewystarczające saldo na wypłatę', withdrawalsProcessed: 'Przetworzono {{count}} wypłat(y).', noWithdrawalsReady: 'Brak wypłat do przetworzenia.', simulated24h: 'Symulacja +24 h · {{count}} maszyn(y) może odebrać{{disaster}}', disasterActivated: '{{icon}} {{name}} aktywowana', noActiveDisaster: 'Brak aktywnej katastrofy', disasterDeactivated: '{{icon}} {{name}} dezaktywowana', invalidMachineType: 'Nieprawidłowy typ maszyny', insufficientBalanceBuy: 'Niewystarczające saldo', boxUnavailable: 'Pudełko niedostępne', invalidBoxQuantity: 'Nieprawidłowa ilość (1, 3, 5 lub 10)', machineNotFound: 'Nie znaleziono maszyny', configNotFound: 'Nie znaleziono konfiguracji', insufficientRepair: 'Niewystarczające saldo na naprawę', noMachinesNeedEnergy: 'Żadna maszyna nie potrzebuje energii', insufficientEnergy: 'Niewystarczające saldo na energię', blizzardOnly: 'Dostępne tylko podczas zamieci', notFrozen: 'Ta maszyna nie jest zamrożona', repairBeforeResume: 'Napraw maszynę przed wznowieniem', payEnergyBeforeClaim: 'Zapłać energię przed odbiorem nagród', nothingToClaim: 'Nic do odebrania (poczekaj 24 h od ostatniego odbioru)', cannotEvolveMore: 'Ta maszyna nie może już ewoluować', needTwoActive: 'Potrzeba 2 aktywnych maszyn tego samego typu', fragmentUndetermined: 'Nie udało się określić fragmentu ewolucji', cancelListingFirst: 'Anuluj ogłoszenie na Marketplace przed sprzedażą systemowi', machineNotInFarm: 'Nie znaleziono maszyny na farmie', resumeBeforeSell: 'Wznów maszynę przed sprzedażą', waitBeforeSystemSell: 'Poczekaj 24 h po zakupie lub fuzji przed sprzedażą systemowi', cannotSellToSystem: 'Tej maszyny nie można sprzedać systemowi', invalidPrice: 'Wprowadź prawidłową cenę', alreadyListed: 'Ta maszyna jest już na Marketplace', listingNotFound: 'Nie znaleziono ogłoszenia', cancelOwnOnly: 'Możesz anulować tylko własne ogłoszenia', cannotBuyOwn: 'Nie możesz kupić własnego ogłoszenia', invalidRecipient: 'Wprowadź prawidłowy email odbiorcy', cannotSendSelf: 'Nie możesz wysłać sprzętu do siebie', cancelBeforeSend: 'Anuluj ogłoszenie na Marketplace przed wysłaniem', insufficientTransferFee: 'Niewystarczające saldo · opłata transferu: {{fee}} MCM', feeCalcFailed: 'Nie udało się obliczyć opłaty transferu', cryptoProdOnly: 'Wpłaty krypto dostępne tylko w produkcji' });
Object.assign(pl.nationalities, { argentina: 'Argentyna', bolivia: 'Boliwia', brasil: 'Brazylia', chile: 'Chile', colombia: 'Kolumbia', costaRica: 'Kostaryka', cuba: 'Kuba', ecuador: 'Ekwador', elSalvador: 'Salwador', espana: 'Hiszpania', estadosUnidos: 'Stany Zjednoczone', guatemala: 'Gwatemala', honduras: 'Honduras', mexico: 'Meksyk', nicaragua: 'Nikaragua', panama: 'Panama', paraguay: 'Paragwaj', peru: 'Peru', puertoRico: 'Portoryko', republicaDominicana: 'Dominikana', uruguay: 'Urugwaj', venezuela: 'Wenezuela', alemania: 'Niemcy', canada: 'Kanada', china: 'Chiny', francia: 'Francja', india: 'Indie', italia: 'Włochy', japon: 'Japonia', portugal: 'Portugalia', reinoUnido: 'Wielka Brytania', otro: 'Inne' });
Object.assign(pl.fragments, { inventoryTitle: 'Inwentarz fragmentów', inventorySubtitle: 'Potrzebujesz {{count}} tego samego typu na każdą ewolucję.', total: '{{count}} łącznie' });
Object.assign(pl.fragments.surpriseBox, { andromeda: { name: 'Pudełko ANDROMEDA', tagline: 'Fragmenty Gen 1 · 3 na pudełko' }, nebula: { name: 'Pudełko NEBULA', tagline: 'Fragmenty Gen 2 · 3 na pudełko' }, titangrid: { name: 'Pudełko TITAN-GRID', tagline: 'Fragmenty Gen 3 · 3 na pudełko' }, voidrunner: { name: 'Pudełko VOID-RUNNER', tagline: 'Fragmenty Gen 4 · 3 na pudełko' }, genesisprime: { name: 'Pudełko GENESIS-PRIME', tagline: 'Fragmenty Gen 5 · 3 na pudełko' } });
Object.assign(pl.fragments.modal, { boxesOpened: 'Otwarto {{count}} pudełek', boxOpened: 'Pudełko otwarte', opening: 'Otwieranie…', obtained: 'Otrzymałeś {{count}} fragmentów!', obtainedBulk: ' ({{boxes}} pudełek × 3)', awesome: 'Świetnie!' });
Object.assign(pl.modals.sell, { title: 'Sprzedaj na Marketplace', subtitle: 'Maszyna opuszcza farmę do sprzedaży lub anulowania ogłoszenia.', suggestedPrice: 'Sugerowana cena', maxDurability: 'Maks. trwałość', maxWear: 'Maks. zużycie', currentDurability: 'Aktualna trwałość', showBreakdown: 'Pokaż rozbicie ceny ▾', hideBreakdown: 'Ukryj rozbicie ▴', catalogPrice: 'Cena katalogowa', evolutionTier: 'Ewolucja (poziom {{tier}})', usageBonus: 'Skumulowane użycie', profitability: 'Rentowność', condition: 'Stan', priceRange: 'Zakres: {{min}} – {{max}} MCM', instantSell: 'Natychmiastowa sprzedaż systemowi', systemDiscount: 'Rabat systemowy', evolutionFragments: 'Fragmenty ewolucji', capApplied: 'Zastosowano limit: maks. 85% katalogu', sellToSystem: 'Sprzedaj systemowi · {{price}} MCM', cooldown: 'Dostępne za {{hours}} (24 h cooldown)', yourPrice: 'Twoja cena (Marketplace)', useSuggested: 'Użyj sugerowanej ceny', publish: 'Opublikuj na Marketplace' });
Object.assign(pl.modals.transfer, { title: 'Wyślij na inne konto', subtitle: 'Maszyna opuszcza farmę. Opłata {{fee}}% ceny katalogowej.', transferFee: 'Opłata transferu', catalogPrice: 'Cena katalogowa', feePercent: 'Opłata ({{percent}}%)', yourBalance: 'Twoje saldo', recipientEmail: 'Email odbiorcy', recipientPlaceholder: 'friend@example.com', localHint: 'Tryb lokalny: spróbuj z {{email}} (konto demo w rejestrze).', insufficientFee: 'Niewystarczające saldo na opłatę.', send: 'Wyślij · {{fee}} MCM' });
Object.assign(pl.modals.evolution, { badge: 'Ewolucja', fusing: 'Łączenie…', completed: 'Ewolucja zakończona!', unitsAndFragments: '2 jednostki + fragmenty', productionBonus: 'EVO {{tier}} · +5% produkcji vs 2× poprzedni', incredible: 'Niesamowite!' });
Object.assign(pl.modals.surpriseBox, { boxesOpened: 'Otwarto {{count}} pudełek', boxOpened: 'Pudełko otwarte', opening: 'Otwieranie…', obtained: 'Otrzymałeś {{count}} fragmentów!', obtainedBulk: ' ({{boxes}} pudełek × 3)', awesome: 'Świetnie!' });
Object.assign(pl.modals.shopDetail, { price: 'Cena', production: 'Produkcja', energy: 'Energia', netPerDay: 'Zysk netto / dzień', roi: 'ROI', repair: 'Naprawa', buy: 'Kup · {{price}} MCM', insufficientBalance: 'Niewystarczające saldo', shortfall: 'Brakuje {{amount}} MCM', close: 'Zamknij', evolutionLine: 'Linia ewolucji', levels: '{{count}} poziomów', fusionHint: 'Połącz 2 aktywne jednostki tego samego poziomu + 10 fragmentów. Każda ewolucja: +5% produkcji vs suma 2 poprzedniego poziomu.', inShop: 'W sklepie', mostPopular: 'Najpopularniejsze' });
Object.assign(pl.farmGrid, { columns: 'Kolumny', gapCompact: 'Kompaktowa', gapNormal: 'Normalna', gapWide: 'Szeroka', fewerColumns: 'Mniej kolumn', moreColumns: 'Więcej kolumn', changeGap: 'Zmień odstępy', ariaLabel: 'Siatka farmy' });

function countKeys(obj, prefix = '') {
  let n = 0;
  for (const [k, v] of Object.entries(obj)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) n += countKeys(v, prefix ? `${prefix}.${k}` : k);
    else n++;
  }
  return n;
}

function flattenLeaves(obj, prefix = '') {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    const p = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) Object.assign(out, flattenLeaves(v, p));
    else out[p] = v;
  }
  return out;
}

function sameAsEnPct(locale) {
  const enFlat = flattenLeaves(en);
  const locFlat = flattenLeaves(locale);
  let same = 0;
  let total = 0;
  for (const [k, v] of Object.entries(enFlat)) {
    total++;
    if (locFlat[k] === v) same++;
  }
  return { same, total, pct: Math.round((same / total) * 1000) / 10 };
}

fs.mkdirSync(outDir, { recursive: true });
for (const [code, data] of [['en', en], ['es', es], ['zh', zh], ['ru', ru], ['pl', pl]]) {
  fs.writeFileSync(path.join(outDir, `${code}.json`), JSON.stringify(data, null, 2) + '\n', 'utf8');
}
const keyCount = countKeys(en);
const sameAsEn = {
  es: sameAsEnPct(es),
  zh: sameAsEnPct(zh),
  ru: sameAsEnPct(ru),
  pl: sameAsEnPct(pl),
};
console.log(JSON.stringify({
  keyCount,
  files: ['en.json', 'es.json', 'zh.json', 'ru.json', 'pl.json'],
  sameAsEn: Object.fromEntries(
    Object.entries(sameAsEn).map(([code, { same, total, pct }]) => [code, { same, total, pct: `${pct}%` }]),
  ),
}));
