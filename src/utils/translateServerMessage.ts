import i18n from '../i18n';

type PatternRule = {
  regex: RegExp;
  key: string;
  params?: (m: RegExpMatchArray) => Record<string, string | number>;
};

/** Exact message → i18n key (English and Spanish from server/dev) */
const EXACT_MAP: Record<string, string> = {
  // English — Cloud Functions success
  'Energy costs paid successfully': 'errors.server.energyPaid',
  'Rewards claimed successfully': 'errors.server.rewardsClaimed',
  'Account already initialized': 'errors.server.accountInitialized',
  'Account created successfully': 'errors.server.accountCreated',
  'Profile saved': 'errors.server.profileSaved',
  'Perfil guardado': 'errors.server.profileSaved',
  'Tutorial completed': 'errors.server.tutorialCompleted',
  'Tutorial completado': 'errors.server.tutorialCompleted',
  'Tutorial guardado': 'errors.server.tutorialSaved',
  'Anuncio publicado en el marketplace': 'errors.server.listingPublished',
  'Listing published on marketplace': 'errors.server.listingPublished',
  'Anuncio cancelado · máquina devuelta a tu granja': 'errors.server.listingCancelled',
  'Listing cancelled · machine returned to your farm': 'errors.server.listingCancelled',
  'Compra realizada · máquina añadida a tu granja': 'errors.server.purchaseComplete',
  'Purchase complete · machine added to your farm': 'errors.server.purchaseComplete',
  'Compra realizada · máquina enviada a tu inventario': 'inventory.toast.purchaseToInventory',
  'Purchase complete · machine in inventory': 'inventory.toast.purchaseToInventory',
  'Anuncio cancelado · máquina enviada a tu inventario': 'inventory.toast.listingCancelledToInventory',
  'Listing cancelled · machine in inventory': 'inventory.toast.listingCancelledToInventory',
  'Máquina instalada en la granja': 'inventory.toast.deployed',
  'Machine deployed to farm': 'inventory.toast.deployed',
  'Máquina guardada en inventario': 'inventory.toast.stored',
  'Machine stored in inventory': 'inventory.toast.stored',
  'Depósito creado': 'errors.server.depositCreated',
  'Deposit created': 'errors.server.depositCreated',
  'Depósitos temporalmente no disponibles: IP del servidor no autorizada en PayKassa. Contacta soporte.':
    'errors.server.depositProviderIpBlocked',
  'Depósitos no configurados en el servidor.': 'errors.server.depositNotConfigured',
  'Ya acreditado': 'errors.server.alreadyCredited',
  'Already credited': 'errors.server.alreadyCredited',
  'MCM acreditados': 'errors.server.mcmCredited',
  'Pago pendiente': 'errors.server.paymentPending',
  'Payment pending': 'errors.server.paymentPending',
  'Cuenta local lista': 'errors.server.localAccountReady',
  'Local account ready': 'errors.server.localAccountReady',
  'Máquina reparada': 'errors.server.machineRepaired',
  'Machine repaired': 'errors.server.machineRepaired',
  'Minería reanudada': 'errors.server.miningResumed',
  'Mining resumed': 'errors.server.miningResumed',
  'Recompensas reclamadas': 'errors.server.rewardsClaimedDev',
  'Rewards claimed': 'errors.server.rewardsClaimedDev',
  'Insufficient balance': 'errors.server.insufficientBalance',
  'Saldo insuficiente': 'errors.server.insufficientBalance',
  'Insufficient balance for repair': 'errors.server.insufficientBalanceRepair',
  'Saldo insuficiente para reparar': 'errors.server.insufficientBalanceRepair',
  'Insufficient balance for energy payment': 'errors.server.insufficientBalanceEnergy',
  'Saldo insuficiente para energía': 'errors.server.insufficientEnergyBalance',
  'No machines require energy payment': 'errors.server.noMachinesEnergy',
  'No hay máquinas que requieran energía': 'errors.server.noMachinesNeedEnergy',
  'Need 2 active machines of the same type to fuse': 'errors.server.needTwoMachines',
  'Necesitas 2 máquinas activas del mismo tipo': 'errors.server.needTwoActiveSame',
  'Invalid machine type': 'errors.server.invalidMachineType',
  'Tipo de máquina inválido': 'errors.server.invalidMachineType',
  'User not found': 'errors.server.userNotFound',
  'Farm not found': 'errors.server.farmNotFound',
  'ASIC not found': 'errors.server.asicNotFound',
  'Must be authenticated': 'errors.server.mustAuthenticate',
  'Reanuda la máquina antes de venderla': 'errors.server.resumeBeforeSell',
  'Resume the machine before selling': 'errors.server.resumeBeforeSell',
  'Esta máquina ya está en el marketplace': 'errors.server.alreadyListed',
  'This machine is already on the marketplace': 'errors.server.alreadyListed',
  'No puedes comprar tu propio anuncio': 'errors.server.cannotBuyOwn',
  'You cannot buy your own listing': 'errors.server.cannotBuyOwn',
  'Indica un precio válido': 'errors.server.invalidPrice',
  'Enter a valid price': 'errors.server.invalidPrice',
  'No puedes enviarte equipos a ti mismo': 'errors.server.cannotSendSelf',
  'You cannot send equipment to yourself': 'errors.server.cannotSendSelf',
  'Fecha de nacimiento inválida': 'errors.server.invalidBirthdate',
  'Invalid date of birth': 'errors.server.invalidBirthdate',
  'La fecha no puede ser futura': 'errors.server.futureBirthdate',
  'Date cannot be in the future': 'errors.server.futureBirthdate',
  'Debes tener al menos 13 años': 'errors.server.minAge',
  'You must be at least 13 years old': 'errors.server.minAge',
  'Nacionalidad no válida': 'errors.server.invalidNationality',
  'Invalid nationality': 'errors.server.invalidNationality',
  'Depósito no encontrado': 'errors.server.depositNotFound',
  'Deposit not found': 'errors.server.depositNotFound',
  'No es tu depósito': 'errors.server.notYourDeposit',
  'Not your deposit': 'errors.server.notYourDeposit',
  'Máquina no encontrada': 'errors.server.machineNotFound',
  'Machine not found': 'errors.server.machineNotFound',
  'Máquina no encontrada en tu granja': 'errors.server.machineNotInFarm',
  'Machine not found in your farm': 'errors.server.machineNotInFarm',
  'Configuración no encontrada': 'errors.server.configNotFound',
  'Configuration not found': 'errors.server.configNotFound',
  'Caja no disponible': 'errors.server.boxUnavailable',
  'Box not available': 'errors.server.boxUnavailable',
  'Cantidad inválida (1, 3, 5 o 10)': 'errors.server.invalidBoxQuantity',
  'Invalid quantity (1, 3, 5 or 10)': 'errors.server.invalidBoxQuantity',
  'Solo disponible durante una nevada': 'errors.server.blizzardOnly',
  'Only available during a blizzard': 'errors.server.blizzardOnly',
  'Esta máquina no está congelada': 'errors.server.notFrozen',
  'This machine is not frozen': 'errors.server.notFrozen',
  'Repara la máquina antes de reanudar': 'errors.server.repairBeforeResume',
  'Repair the machine before resuming': 'errors.server.repairBeforeResume',
  'Paga la energía antes de reclamar recompensas': 'errors.server.payEnergyBeforeClaim',
  'Pay energy before claiming rewards': 'errors.server.payEnergyBeforeClaim',
  'Nada que reclamar (espera 24 h desde la última reclamación)': 'errors.server.nothingToClaim',
  'Nothing to claim (wait 24 h since last claim)': 'errors.server.nothingToClaim',
  'Esta máquina no puede evolucionar más': 'errors.server.cannotEvolveMore',
  'This machine cannot evolve further': 'errors.server.cannotEvolveMore',
  'No se pudo determinar el fragmento de evolución': 'errors.server.fragmentUndetermined',
  'Could not determine evolution fragment': 'errors.server.fragmentUndetermined',
  'Cancela el anuncio del marketplace antes de vender al sistema': 'errors.server.cancelListingFirst',
  'Cancel marketplace listing before selling to system': 'errors.server.cancelListingFirst',
  'Debes esperar 5 min tras comprar o fusionar antes de vender': 'errors.server.waitBeforeSystemSell',
  'Wait 5 min after buy or fusion before selling': 'errors.server.waitBeforeSystemSell',
  'Esta máquina no puede venderse al sistema': 'errors.server.cannotSellToSystem',
  'This machine cannot be sold to the system': 'errors.server.cannotSellToSystem',
  'Anuncio no encontrado': 'errors.server.listingNotFound',
  'Listing not found': 'errors.server.listingNotFound',
  'Solo puedes cancelar tus propios anuncios': 'errors.server.cancelOwnOnly',
  'You can only cancel your own listings': 'errors.server.cancelOwnOnly',
  'Indica un correo válido del destinatario': 'errors.server.invalidRecipientEmail',
  'Enter a valid recipient email': 'errors.server.invalidRecipientEmail',
  'Indica un correo o nickname válido del destinatario': 'errors.server.invalidRecipientEmail',
  'Enter a valid recipient email or nickname': 'errors.server.invalidRecipientEmail',
  'No hay ninguna cuenta con ese correo': 'errors.server.recipientNotFound',
  'No hay ninguna cuenta con ese correo o nickname': 'errors.server.recipientNotFound',
  'Cancela el anuncio del marketplace antes de enviar': 'errors.server.cancelBeforeSend',
  'Cancel marketplace listing before sending': 'errors.server.cancelBeforeSend',
  'No se pudo calcular la comisión de envío': 'errors.server.feeCalcFailed',
  'Could not calculate transfer fee': 'errors.server.feeCalcFailed',
  'Depósitos crypto disponibles solo en producción': 'errors.server.cryptoProdOnly',
  'Crypto deposits available in production only': 'errors.server.cryptoProdOnly',
  'Ya tienes un depósito pendiente. Complétalo o espera a que expire antes de crear otro.':
    'errors.server.depositOneAtATime',
  'You already have a pending deposit. Complete it or wait until it expires before creating another.':
    'errors.server.depositOneAtATime',
  'No hay desastre activo': 'errors.server.noActiveDisaster',
  'No active disaster': 'errors.server.noActiveDisaster',
  'Cantidad inválida': 'errors.server.invalidAmount',
  'Invalid amount': 'errors.server.invalidAmount',
  'Saldo insuficiente para retirar': 'errors.server.insufficientWithdrawBalance',
  'Insufficient balance to withdraw': 'errors.server.insufficientWithdrawBalance',
  'Sin retiros listos para procesar.': 'errors.server.noWithdrawalsReady',
  'No withdrawals ready to process.': 'errors.server.noWithdrawalsReady',
  'Paga energía antes de reclamar': 'errors.server.payEnergyBeforeClaim',
  'Pay energy before claiming': 'errors.server.payEnergyBeforeClaim',
  'Paga energía para encender': 'errors.server.payEnergyToTurnOn',
  'Pay energy to turn on': 'errors.server.payEnergyToTurnOn',
  'Dirección de retiro guardada.': 'bank.payoutSaved',
  'Withdrawal address saved.': 'bank.payoutSaved',
  'Configura una dirección de retiro válida en tu cuenta antes de retirar.':
    'bank.payoutRequired',
  'Set a valid withdrawal address in your account before withdrawing.': 'bank.payoutRequired',
  'Dirección de retiro no válida para la red seleccionada.': 'bank.payoutInvalid',
  'Invalid withdrawal address for the selected network.': 'bank.payoutInvalid',
  'Retiros automáticos no configurados en el servidor. Contacta con soporte.':
    'errors.server.withdrawAutomationNotConfigured',
  'Automated withdrawals are not configured on the server. Contact support.':
    'errors.server.withdrawAutomationNotConfigured',
  'Meta Bot: no hay recompensas listas para reclamar': 'errors.server.metaBotNothingToClaim',
  'Los retiros están bloqueados para esta cuenta.': 'errors.server.withdrawalsBlocked',
  'Withdrawals are blocked for this account.': 'errors.server.withdrawalsBlocked',
  'Red de retiro no válida.': 'bank.payoutInvalid',
  'Invalid withdrawal network.': 'bank.payoutInvalid',
  'No se pudo procesar el retiro en este momento. Inténtalo más tarde.':
    'errors.server.withdrawDailyLimit',
  'Could not process the withdrawal right now. Please try again later.':
    'errors.server.withdrawDailyLimit',
  'PIN de retiro incorrecto.': 'errors.server.withdrawPinIncorrect',
  'Incorrect withdrawal PIN.': 'errors.server.withdrawPinIncorrect',
  'Debes crear un PIN de retiro antes de continuar.': 'errors.server.withdrawPinRequired',
  'You must create a withdrawal PIN before continuing.': 'errors.server.withdrawPinRequired',
  'Introduce tu PIN de retiro de 6 dígitos.': 'withdraw.pinInvalid',
  'Enter your 6-digit withdrawal PIN.': 'withdraw.pinInvalid',
  'El PIN debe tener 6 dígitos numéricos.': 'withdraw.pinInvalid',
  'PIN must be exactly 6 numeric digits.': 'withdraw.pinInvalid',
  'Ya tienes un PIN de retiro configurado.': 'errors.server.withdrawPinAlreadySet',
  'You already have a withdrawal PIN configured.': 'errors.server.withdrawPinAlreadySet',
  'PIN de retiro creado.': 'withdraw.pinCreated',
  'Withdrawal PIN created.': 'withdraw.pinCreated',
};

const PATTERN_RULES: PatternRule[] = [
  {
    regex: /^Secret must be at least 16 bytes \(128 bits\), got \d+ bytes$/,
    key: 'errors.server.payout2faSecretTooShort',
  },
  {
    regex: /^NOWPAYMENTS_PAYOUT_2FA_SECRET inválido: demasiado corto\./,
    key: 'errors.server.payout2faSecretTooShort',
  },
  {
    regex: /^NOWPAYMENTS_PAYOUT_2FA_SECRET inválido: debe ser Base32/,
    key: 'errors.server.payout2faSecretInvalid',
  },
  {
    regex: /^Las cuentas nuevas pueden retirar tras (\d+) días\. Te faltan (\d+) día\(s\)\.$/,
    key: 'errors.server.withdrawNewAccountLock',
    params: (m) => ({ days: Number(m[2]) }),
  },
  {
    regex: /^Límite de retiros alcanzado \((\d+) cada (\d+) días\)\. Próximo disponible: (\d{4}-\d{2}-\d{2})\.$/,
    key: 'errors.server.withdrawRateLimit',
    params: (m) => ({ limit: Number(m[1]), days: Number(m[2]), date: m[3] }),
  },
  {
    regex: /^El monto mínimo para (.+) es \$([\d.]+) USD/,
    key: 'errors.server.depositBelowProviderMin',
    params: (m) => ({ asset: m[1], min: m[2] }),
  },
  {
    regex: /^El monto es demasiado bajo para (.+)\. Mínimo actual: \$([\d.]+) USD\./,
    key: 'errors.server.depositBelowProviderMin',
    params: (m) => ({ asset: m[1], min: m[2] }),
  },
  {
    regex: /amountTo is too small/i,
    key: 'errors.server.depositAmountTooSmall',
  },
  {
    regex: /crypto amount [\d.]+ is less than minimal/i,
    key: 'errors.server.depositAmountTooSmall',
  },
  {
    regex: /^El monto \$([\d.]+) USD equivale a ([\d.]+) (\w+), por debajo del mínimo \(([\d.]+)\)\. Usa al menos \$([\d.]+) USD\.$/,
    key: 'errors.server.depositCryptoBelowMin',
    params: (m) => ({
      amount: m[1],
      payCrypto: m[2],
      currency: m[3],
      minCrypto: m[4],
      minUsd: m[5],
    }),
  },
  {
    regex: /^Meta Bot activated$/,
    key: 'errors.server.metaBotActivated',
  },
  {
    regex: /^Meta Bot already active$/,
    key: 'errors.server.metaBotAlreadyActive',
  },
  {
    regex: /^Meta Bot active for (\d+) days?$/,
    key: 'errors.server.metaBotRented',
    params: (m) => ({ days: Number(m[1]) }),
  },
  {
    regex: /^Meta Bot already ran today$/,
    key: 'errors.server.metaBotAlreadyRan',
  },
  {
    regex: /^Meta Bot completed daily run$/,
    key: 'errors.server.metaBotRunComplete',
    params: () => ({ summary: '' }),
  },
  {
    regex: /^Meta Bot enabled$/,
    key: 'errors.server.metaBotEnabled',
  },
  {
    regex: /^Meta Bot disabled$/,
    key: 'errors.server.metaBotDisabledMsg',
  },
  {
    regex: /^Meta Bot is disabled$/,
    key: 'errors.server.metaBotDisabled',
  },
  {
    regex: /^Farm slot purchased \((\d+) total\)$/,
    key: 'errors.server.farmSlotPurchased',
    params: (m) => ({ capacity: Number(m[1]) }),
  },
  {
    regex: /^Farm slot limit reached/,
    key: 'errors.server.farmSlotLimit',
  },
  {
    regex: /^Insufficient balance for evolution \(([\d.]+) MCM\)$/,
    key: 'machine.stats.needEvolutionMcm',
    params: (m) => ({ cost: Number(m[1]) }),
  },
  {
    regex: /^Successfully purchased (.+)$/,
    key: 'errors.server.buySuccess',
    params: (m) => ({ machineType: m[1] }),
  },
  {
    regex: /^Compraste (.+)$/,
    key: 'errors.server.boughtMachine',
    params: (m) => ({ machineType: m[1] }),
  },
  {
    regex: /^ASIC (.+) repaired successfully$/,
    key: 'errors.server.repairSuccess',
    params: (m) => ({ asicId: m[1] }),
  },
  {
    regex: /^Evolucionaste 2x (.+) → (.+)$/,
    key: 'errors.server.fusionSuccess',
    params: (m) => ({ from: m[1], to: m[2] }),
  },
  {
    regex: /^Evolved 2× (.+) → (.+)$/,
    key: 'errors.server.fusionSuccess',
    params: (m) => ({ from: m[1], to: m[2] }),
  },
  {
    regex: /^Fusionaste en (.+)$/,
    key: 'errors.server.fusedInto',
    params: (m) => ({ type: m[1] }),
  },
  {
    regex: /^Fused into (.+)$/,
    key: 'errors.server.fusedInto',
    params: (m) => ({ type: m[1] }),
  },
  {
    regex: /^Equipo enviado a (.+) · comisión ([\d.]+) MCM$/,
    key: 'errors.server.transferSuccess',
    params: (m) => ({ email: m[1], fee: m[2] }),
  },
  {
    regex: /^Envío en proceso a (.+) · comisión ([\d.]+) MCM$/,
    key: 'errors.server.transferPending',
    params: (m) => ({ email: m[1], fee: m[2] }),
  },
  {
    regex: /^Transfer in progress to (.+) · fee ([\d.]+) MCM$/,
    key: 'errors.server.transferPending',
    params: (m) => ({ email: m[1], fee: m[2] }),
  },
  {
    regex: /^Enviaste ([\d.]+) MCM a (.+)$/,
    key: 'errors.server.sendMcmSuccess',
    params: (m) => ({ amount: m[1], recipient: m[2] }),
  },
  {
    regex: /^Sent ([\d.]+) MCM to (.+)$/,
    key: 'errors.server.sendMcmSuccess',
    params: (m) => ({ amount: m[1], recipient: m[2] }),
  },
  {
    regex: /^Solo puedes enviar MCM tras (\d+) día\(s\) más de antigüedad en el juego$/,
    key: 'errors.server.mcmTransferAgeLock',
    params: (m) => ({ days: m[1] }),
  },
  {
    regex: /^Equipment sent to (.+) · fee ([\d.]+) MCM$/,
    key: 'errors.server.transferSuccess',
    params: (m) => ({ email: m[1], fee: m[2] }),
  },
  {
    regex: /^Vendiste al sistema por ([\d.]+) MCM$/,
    key: 'errors.server.systemSellSuccess',
    params: (m) => ({ price: m[1] }),
  },
  {
    regex: /^Sold to system for ([\d.]+) MCM$/,
    key: 'errors.server.systemSellSuccess',
    params: (m) => ({ price: m[1] }),
  },
  {
    regex: /^Retiro enviado: recibirás ~([\d.]+) USD en crypto \(comisión ([\d.]+) MCM\)\. Envío automático inmediato\.$/,
    key: 'errors.server.withdrawRequestedImmediate',
    params: (m) => ({ net: m[1], fee: m[2] }),
  },
  {
    regex: /^Retiro solicitado: recibirás ([\d.]+) MCM \(comisión ([\d.]+) MCM\)\. Se procesará en ~(\d+) h\.$/,
    key: 'errors.server.withdrawRequested',
    params: (m) => ({ net: m[1], fee: m[2], hours: m[3] }),
  },
  {
    regex: /^Withdrawal sent: you will receive ~([\d.]+) USD in crypto \(fee ([\d.]+) MCM\)\. Immediate automatic payout\.$/,
    key: 'errors.server.withdrawRequestedImmediate',
    params: (m) => ({ net: m[1], fee: m[2] }),
  },
  {
    regex: /^Withdrawal requested: you will receive ([\d.]+) MCM \(fee ([\d.]+) MCM\)\. Processed in ~(\d+) h\.$/,
    key: 'errors.server.withdrawRequested',
    params: (m) => ({ net: m[1], fee: m[2], hours: m[3] }),
  },
  {
    regex: /^Retiro solicitado: recibirás ([\d.]+) MCM \(comisión ([\d.]+) MCM\)\. Se procesará en ~15 s \(dev\)\.$/,
    key: 'errors.server.withdrawRequested',
    params: (m) => ({ net: m[1], fee: m[2], hours: '0' }),
  },
  {
    regex: /^\+([\d.]+) MCM añadidos \(dev\)$/,
    key: 'errors.server.devMcmAdded',
    params: (m) => ({ amount: m[1] }),
  },
  {
    regex: /^\+([\d.]+) MCM added \(dev\)$/,
    key: 'errors.server.devMcmAdded',
    params: (m) => ({ amount: m[1] }),
  },
  {
    regex: /^Retiro mínimo: ([\d.]+) MCM \(\$([\d.]+) USD\)$/,
    key: 'errors.server.minWithdraw',
    params: (m) => ({ min: m[1] }),
  },
  {
    regex: /^Minimum withdrawal: ([\d.]+) MCM \(\$([\d.]+) USD\)$/,
    key: 'errors.server.minWithdraw',
    params: (m) => ({ min: m[1] }),
  },
  {
    regex: /^Cantidad inválida \(0\.01 – 1 000 000\)$/,
    key: 'errors.server.invalidQuantity',
  },
  {
    regex: /^Invalid quantity \(0\.01 – 1,000,000\)$/,
    key: 'errors.server.invalidQuantity',
  },
  {
    regex: /^Necesitas (\d+)× (.+) \(tienes (\d+)\)$/,
    key: 'errors.server.needFragments',
    params: (m) => ({ required: m[1], fragment: m[2], owned: m[3] }),
  },
  {
    regex: /^You need (\d+)× (.+) \(you have (\d+)\)$/,
    key: 'errors.server.needFragments',
    params: (m) => ({ required: m[1], fragment: m[2], owned: m[3] }),
  },
  {
    regex: /^Saldo insuficiente · comisión de envío: ([\d.]+) MCM$/,
    key: 'errors.server.insufficientTransferFee',
    params: (m) => ({ fee: m[1] }),
  },
  {
    regex: /^Insufficient balance · transfer fee: ([\d.]+) MCM$/,
    key: 'errors.server.insufficientTransferFee',
    params: (m) => ({ fee: m[1] }),
  },
  {
    regex: /^Abriste (.+): (.+)$/,
    key: 'errors.server.openedBox',
    params: (m) => ({ name: m[1], summary: m[2] }),
  },
  {
    regex: /^Opened (.+): (.+)$/,
    key: 'errors.server.openedBox',
    params: (m) => ({ name: m[1], summary: m[2] }),
  },
  {
    regex: /^Debes esperar (\d+) min tras comprar o fusionar antes de vender$/,
    key: 'errors.server.waitBeforeSystemSell',
  },
  {
    regex: /^Wait (\d+) min after buy or fusion before selling$/,
    key: 'errors.server.waitBeforeSystemSell',
  },
  {
    regex: /^\+24 h simuladas · (\d+) máquina\(s\) pueden reclamar(.*)$/,
    key: 'errors.server.simulated24h',
    params: (m) => ({ count: m[1], disaster: m[2] }),
  },
  {
    regex: /^\+24 h simulated · (\d+) machine\(s\) can claim(.*)$/,
    key: 'errors.server.simulated24h',
    params: (m) => ({ count: m[1], disaster: m[2] }),
  },
  {
    regex: /^(\S+) (.+) activado$/,
    key: 'errors.server.disasterActivated',
    params: (m) => ({ icon: m[1], name: m[2] }),
  },
  {
    regex: /^(\S+) (.+) activated$/,
    key: 'errors.server.disasterActivated',
    params: (m) => ({ icon: m[1], name: m[2] }),
  },
  {
    regex: /^(\S+) (.+) desactivado$/,
    key: 'errors.server.disasterDeactivated',
    params: (m) => ({ icon: m[1], name: m[2] }),
  },
  {
    regex: /^(\S+) (.+) deactivated$/,
    key: 'errors.server.disasterDeactivated',
    params: (m) => ({ icon: m[1], name: m[2] }),
  },
  {
    regex: /^(\d+) retiro\(s\) procesado\(s\)\.$/,
    key: 'errors.server.withdrawalsProcessed',
    params: (m) => ({ count: m[1] }),
  },
  {
    regex: /^(\d+) withdrawal\(s\) processed\.$/,
    key: 'errors.server.withdrawalsProcessed',
    params: (m) => ({ count: m[1] }),
  },
  {
    regex: /^Energía pagada( \(×2 por nevada\))?( · \d+ días de energía prepagada)?$/,
    key: 'errors.server.energyPaidDev',
    params: (m) => ({ note: m[1] ?? '', extra: m[2] ?? '' }),
  },
  {
    regex: /^Energy paid( \(×2 due to blizzard\))?( · \d+ days prepaid energy)?$/,
    key: 'errors.server.energyPaidDev',
    params: (m) => ({ note: m[1] ?? '', extra: m[2] ?? '' }),
  },
  {
    regex: /^¡Máquina (Spark-V1) reclamada! Se descontaron (\d+) puntos de referidos\.$/,
    key: 'bank.referralRewardClaimed',
    params: (m) => ({ machine: m[1], points: m[2] }),
  },
  {
    regex: /^Necesitas (\d+) puntos de referidos para reclamar la máquina Spark\.$/,
    key: 'bank.referralPointsNeed',
    params: (m) => ({ required: m[1], current: '0' }),
  },
];

/**
 * Maps known server/backend messages (English and Spanish) to i18n keys.
 * Returns the original message if no mapping is found.
 */
export function translateServerMessage(message: string | undefined | null): string {
  if (message == null || typeof message !== 'string') {
    return '';
  }
  const trimmed = message.trim();
  if (!trimmed) return '';

  const exactKey = EXACT_MAP[trimmed];
  if (exactKey) {
    return i18n.t(exactKey);
  }

  for (const rule of PATTERN_RULES) {
    const match = trimmed.match(rule.regex);
    if (match) {
      const params = rule.params?.(match);
      return i18n.t(rule.key, params);
    }
  }

  return message;
}
