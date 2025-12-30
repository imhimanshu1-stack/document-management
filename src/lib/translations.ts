export const translations = {
  es: {
    // General
    search: 'Buscar...',
    appName: 'TaxControl ECSA',
    new: 'Nuevo',
    save: 'Guardar',
    cancel: 'Cancelar',
    edit: 'Editar',
    delete: 'Eliminar',
    view: 'Ver',
    actions: 'Acciones',
    status: 'Estado',
    company: 'Empresa',
    authority: 'Autoridad',
    dueDate: 'Fecha Venc.',
    uploadDate: 'Fecha Carga',
    documentName: 'Nombre Documento',
    other: 'Otro',
    download: 'Descargar',
    back: 'Atrás',
    on: 'el',
    email: 'Correo electrónico',
    filter: 'Filtrar',
    all: 'Todos',
    clearFilters: 'Limpiar Filtros',
    export: 'Exportar',
    continue: 'Continuar',

    // Delete Dialog
    deleteDialog: {
      title: '¿Estás seguro de que quieres eliminar este documento?',
      description: 'Esta acción no se puede deshacer. Esto eliminará permanentemente el documento.',
    },
    
    // Sidebar
    sidebar: {
      dashboard: 'Dashboard',
      documents: 'Documentos',
      upload: 'Subir Documento',
      alerts: 'Alertas',
      administration: 'Administración',
    },
    
    // Header
    userMenu: {
      profile: 'Perfil',
      profileDescription: 'Esta es la información de tu perfil.',
      billing: 'Facturación',
      settings: 'Ajustes',
      logout: 'Cerrar Sesión',
      support: 'Soporte Técnico',
      adminDescription: 'Como Administrador, tienes acceso a todas las funcionalidades, incluyendo la gestión de usuarios y la configuración del sistema.',
      operatorDescription: 'Como Operario, puedes cargar y gestionar documentos, pero no tienes acceso a la administración de usuarios.',
      lectorDescription: 'Como Lector, solo puedes ver la información de los documentos y navegar por la aplicación.',
      permissions: 'Permisos',
      resetPasswordDescription: 'Cambia tu contraseña aquí. Después de guardarla, serás desconectado.',
      currentPassword: 'Contraseña Actual',
      newPassword: 'Nueva Contraseña',
      confirmNewPassword: 'Confirmar Nueva Contraseña',
      changePassword: 'Cambiar Contraseña',
      resetPassword: {
        title: 'Restablecer Contraseña',
        dialogDescription: 'Ingresa tu correo electrónico para recibir un enlace para restablecer tu contraseña.',
        sendLink: 'Enviar Enlace',
        successTitle: 'Enlace Enviado',
        successDescription: 'Se ha enviado un enlace para restablecer tu contraseña a tu correo electrónico.',
        errorTitle: 'Error',
        emailRequired: 'Por favor, ingresa un correo electrónico válido.',
      }
    },

    // Login Page
    loginPage: {
      title: 'TaxControl ECSA',
      subtitle: 'Sistema integral de cumplimiento tributario para ECSA. Mantén el control de tus documentos y no pierdas plazos importantes.',
      feature1: {
        title: 'Documentos Organizados',
        description: 'Sube y organiza PDFs, Word y Excel de forma segura',
      },
      feature2: {
        title: 'Alertas Inteligentes',
        description: 'Recibe avisos 7, 3 y 1 día antes de vencimientos',
      },
      feature3: {
        title: 'Cumplimiento Garantizado',
        description: 'Especialmente diseñado para organismos de control ECSA',
      },
      card: {
        title: 'Acceso al Sistema',
        description: 'Ingresa para comenzar a gestionar tu cumplimiento tributario',
      },
      tabs: {
        login: 'Iniciar Sesión',
      },
      form: {
        emailLabel: 'Correo electrónico',
        emailPlaceholder: 'usuario@empresa.com',
        passwordLabel: 'Contraseña',
        loginButton: 'Iniciar Sesión',
        forgotPassword: '¿Olvidaste tu contraseña?',
      },
    },

    // Dashboard
    dashboard: {
      subtitle: 'Aquí tienes un resumen de tu actividad tributaria.',
      upcomingDeadlines7Days: 'Plazos Próximos (7 días)',
      daysRemaining: '{days} días restantes',
      noUpcomingDeadlines: 'No hay vencimientos próximos en los siguientes 7 días.',
      noOverdueDocuments: '¡Excelente! No hay documentos vencidos.',
      export: 'Reportes',
    },
    dashboardTitle: 'Bienvenido a TaxControl ECSA',
    totalDocuments: 'Documentos Totales',
    upcomingDeadlines: 'Plazos Próximos',
    overdueDocuments: 'Plazos Vencidos',
    completedTasks: 'Tareas Completadas',
    documentsByStatus: 'Documentos por Estado',
    recentDocuments: 'Documentos Recientes',
    viewAll: 'Ver todos',
    file: 'Archivo',
    overdueDaysAgo: 'Vencido hace {days} días',

    // Document Status
    pending: 'Pendiente',
    completed: 'Completado',
    overdue: 'Vencido',
    documentStatus: {
      initialized: 'Inicializado',
      inProgress: 'En progreso',
    },

    // Documents Page
    documentsTitle: 'Gestión de Documentos',
    documentsSubtitle: 'Busca, filtra y gestiona todos tus documentos tributarios.',
    filterByCompany: 'Filtrar por empresa',
    filterByStatus: 'Filtrar por estado',
    newDocument: 'Nuevo Documento',
    
    // Upload Page
    uploadTitle: 'Carga Inteligente de Documentos',
    uploadSubtitle: 'Arrastra o selecciona un archivo para que la IA extraiga la información clave.',
    dropzone: 'Arrastra y suelta un archivo aquí, o haz clic para seleccionar',
    fileTypes: 'PDF, Word, Excel, ZIP hasta 10MB',
    analyzingFile: 'Analizando documento...',
    analysisComplete: 'Análisis completo',
    documentType: 'Tipo de Documento',
    relevantDates: 'Fechas Relevantes',
    involvedParties: 'Partes Involucradas',
    summary: 'Resumen (IA)',
    calculationType: 'Cálculo de Vencimiento',
    businessDays: 'Días hábiles',
    calendarDays: 'Días calendario',
    uploadPage: {
      title: 'Subir Nuevo Documento',
      form: {
        authorityType: 'Tipo de Autoridad',
        selectAuthorityType: 'Selecciona el tipo',
        authorityName: 'Nombre de la Autoridad',
        authorityNamePlaceholder: 'Ej. SRI Quito, Municipio de Guayaquil',
        documentTypePlaceholder: 'Ej. Declaración IVA, Permiso Funcionamiento',
        company: 'Compañía ECSA',
        selectCompany: 'Selecciona la compañía',
        notificationDate: 'Fecha de Notificación',
        deadlineDays: 'Días de Plazo',
        deadlineDaysPlaceholder: 'Ej. 0-365',
        dayType: 'Tipo de Días',
        selectDayType: 'Selecciona el tipo',
        trackingId: 'Número de Trámite/Oficio',
        trackingIdPlaceholder: 'Ej. OF-SRI-2024-001234',
        documentTitle: 'Título del Documento',
        documentTitlePlaceholder: 'Ej. Declaración IVA - OF-001234',
        relatedDocument: 'Documento Relacionado (Opcional)',
        noRelatedDocument: 'Sin documento relacionado',
        summaryPlaceholder: 'El resumen generado por IA aparecerá aquí...',
        description: 'Descripción (Opcional)',
        descriptionPlaceholder: 'Describe el contenido o propósito del documento...',
      },
      validations: {
        authorityTypeRequired: 'Tipo de autoridad es requerido',
        companyRequired: 'Compañía es requerida',
        notificationDateRequired: 'La fecha de notificación es requerida.',
        trackingIdRequired: 'Número de trámite es requerido',
        documentTitleRequired: 'Título del documento es requerido',
        deadlineDaysRequired: 'Días de plazo es requerido.',
        deadlineDaysInvalid: 'Debe ser un número entre 0 y 365.',
      },
      toasts: {
        fileTooLargeTitle: 'Archivo demasiado grande',
        fileTooLargeDescription: 'Por favor, selecciona un archivo de menos de 10MB.',
        analysisCompleteDescription: 'La IA ha rellenado los campos del formulario.',
        analysisErrorTitle: 'Error de Análisis',
        analysisErrorDescription: 'No se pudo extraer la información del documento.',
        documentProcessedTitle: 'Documento Procesado',
        documentProcessedDescription: 'El documento ha sido subido y procesado:',
      },
      errors: {
        accessDenied: 'Acceso Denegado',
        readerCannotUpload: 'El rol Lector no puede subir documentos.',
        readerCannotEdit: 'El rol Lector no puede editar documentos.',
      },
      submitButton: 'Subir y Procesar',
    },
    
    // Alerts Page
    alertsTitle: 'Centro de Alertas',
    alertsSubtitle: 'Gestiona tus notificaciones y mantente al día.',
    upcoming: 'Próximas',
    system: 'Sistema',
    alertsPage: {
      newDocuments: 'Nuevos Ingresos',
      upcomingDeadlines: 'Próximos Vencimientos',
      overdueDocuments: 'Documentos Vencidos',
      noAlerts: 'No hay alertas de este tipo.',
    },

    // Admin Page
    adminTitle: 'Administración',
    adminSubtitle: 'Invita y gestiona los roles de los miembros de tu equipo y la configuración del sistema.',
    inviteUser: 'Invitar Usuario',
    inviteUserDialog: {
      title: 'Invitar nuevo usuario',
      description: 'Ingresa el email del usuario para enviarle una invitación.',
      email: 'Email',
      role: 'Rol',
      admin: 'Administrador',
      operator: 'Operario',
      lector: 'Lector',
      sendInvite: 'Enviar Invitación'
    },
    usersTable: {
      name: 'Nombre',
      email: 'Email',
      role: 'Rol',
    },
    adminPage: {
      smtp: {
        title: 'Configuración de Correo (SMTP)',
        description: 'Configura el servidor de correo externo para el envío de notificaciones automáticas. La configuración guardada debe ser aplicada como variables de entorno en el servidor.',
        host: 'Servidor SMTP (Host)',
        port: 'Puerto',
        user: 'Usuario',
        password: 'Contraseña',
        security: 'Seguridad',
        securityNone: 'Ninguna',
        saveButton: 'Guardar Configuración',
        testButton: 'Probar Conexión',
        saveSuccessTitle: 'Configuración Guardada (Simulado)',
        saveSuccessDescription: 'En producción, estos valores deben establecerse como variables de entorno.',
        testInProgressTitle: 'Probando Conexión...',
        testInProgressDescription: 'Enviando un correo de prueba a la cuenta de usuario SMTP.',
        testSuccessTitle: 'Correo de Prueba Enviado',
        testSuccessDescription: 'Revisa la bandeja de entrada del usuario SMTP para confirmar la recepción.',
        testErrorTitle: 'Error de Conexión',
        testErrorDescription: 'No se pudo enviar el correo. Verifica las variables de entorno del servidor y los registros.',
        appPassword: {
          title: '¿Usas Gmail con autenticación en 2 pasos (2FA)?',
          description: 'Si es así, no puedes usar tu contraseña normal. Debes generar una <strong>"Contraseña de aplicación"</strong> desde la configuración de seguridad de tu cuenta de Google y usarla aquí. <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener noreferrer" class="underline font-semibold">Haz clic aquí para generar una.</a>'
        }
      }
    },


    // Document Details Page
    documentDetails: {
      welcome: 'Bienvenido',
      subtitle: 'Gestiona tus documentos legales y mantén el cumplimiento actualizado',
      documentIdLabel: 'Trámite',
      fileLabel: 'Archivo',
      entryDateLabel: 'Fecha de Ingreso',
      notificationDateLabel: 'Fecha de notificación',
      dueDateLabel: 'Fecha de vencimiento',
      enteredBy: 'Ingresado por',
      createdBy: 'Creado por',
      generalInfo: {
        title: 'Información General',
        documentType: 'Tipo de documento',
        notificationDate: 'Fecha de notificación',
        fileSize: 'Tamaño del archivo',
        description: 'Descripción',
      },
      deadlines: {
        title: 'Información de Plazos',
        grantedTerm: 'Plazo otorgado',
        extractedDeadlines: 'Plazo extraído',
        deadlinesIdentified: 'plazos identificados',
        calculatedDueDate: 'Vencimiento calculado',
        defaultToCalculated: 'por defecto',
      },
      aiSummary: {
        title: 'Resumen del Documento (IA)',
        noSummary: 'No hay resumen disponible para este documento.',
        editTitle: 'Editar Resumen',
        editDescription: 'Modifica el resumen generado por la IA.',
      },
      activities: {
        title: 'Actividades a realizar',
        addActivity: 'Agregar Actividad',
        completedBy: 'Completado por',
        addTitle: 'Añadir Nueva Actividad'
      },
      responses: {
        title: 'Contestaciones',
        addResponse: 'Ingresar Contestación',
        noResponses: 'No hay contestaciones registradas aún.',
        noResponsesHint: 'Haz clic en "Ingresar Contestación" para agregar la primera.',
        responseDate: 'Fecha de Contestación',
        contactMethod: 'Medio de Contacto',
        noAttachment: 'Sin documento adjunto',
        recipientAuthority: 'Autoridad Destinataria',
        notes: 'Notas',
        registeredBy: 'Registrado por',
        dialog: {
          title: 'Ingresar Nueva Contestación',
          description: 'Complete el formulario para registrar una nueva contestación.',
          responseDate: 'Fecha de Contestación',
          recipientAuthority: 'Autoridad Destinataria',
          selectAuthority: 'Seleccione la autoridad',
          municipality: 'Municipio',
          ministry: 'Ministerio',
          contactMethod: 'Medio de Contacto',
          selectMethod: 'Seleccione el medio',
          physicalWindow: 'Ventanilla Física',
          virtualWindow: 'Ventanilla Virtual',
          notes: 'Notas',
          notesPlaceholder: 'Añade notas o comentarios relevantes...',
          attachment: 'Documento Adjunto',
          saveResponse: 'Guardar Contestación'
        }
      },
    },

    priority: {
      low: 'Baja',
      medium: 'Media',
      high: 'Alta',
    }
  },
  zh: {
    // General
    search: '搜索...',
    appName: '税务合规ECSA',
    new: '新的',
    save: '保存',
    cancel: '取消',
    edit: '编辑',
    delete: '删除',
    view: '查看',
    actions: '操作',
    status: '状态',
    company: '公司',
    authority: '机构',
    dueDate: '截止日期',
    uploadDate: '上传日期',
    documentName: '文件名称',
    other: '其他',
    download: '下载',
    back: '返回',
    on: '于',
    email: '电子邮件',
    filter: '筛选',
    all: '全部',
    clearFilters: '清除筛选',
    export: '导出',
    continue: '继续',

     // Delete Dialog
    deleteDialog: {
      title: '您确定要删除此文件吗？',
      description: '此操作无法撤销。这将永久删除该文件。',
    },

    // Sidebar
    sidebar: {
      dashboard: '仪表板',
      documents: '文件',
      upload: '上传文件',
      alerts: '警报',
      administration: '管理',
    },
    
    // Header
    userMenu: {
      profile: '个人资料',
      profileDescription: '这是您的个人资料信息。',
      billing: '账单',
      settings: '设置',
      logout: '登出',
      support: '技术支持',
      adminDescription: '作为管理员，您可以访问所有功能，包括用户管理和系统配置。',
      operatorDescription: '作为操作员，您可以上传和管理文件，但无权访问用户管理。',
      lectorDescription: '作为读者，您只能查看文档信息并浏览应用程序。',
      permissions: '权限',
      resetPasswordDescription: '在这里更改您的密码。保存后，您将被注销。',
      currentPassword: '当前密码',
      newPassword: '新密码',
      confirmNewPassword: '确认新密码',
      changePassword: '更改密码',
      resetPassword: {
        title: '重设密码',
        dialogDescription: '请输入您的电子邮件以接收密码重置链接。',
        sendLink: '发送链接',
        successTitle: '链接已发送',
        successDescription: '密码重置链接已发送到您的电子邮件。',
        errorTitle: '错误',
        emailRequired: '请输入有效的电子邮件地址。',
      }
    },

    // Login Page
    loginPage: {
      title: '税务合规ECSA',
      subtitle: 'ECSA的综合税务合规系统。掌控您的文件，不错过任何重要截止日期。',
      feature1: {
        title: '文件整理',
        description: '安全地上传和整理PDF、Word和Excel文件',
      },
      feature2: {
        title: '智能警报',
        description: '在截止日期前7天、3天和1天收到提醒',
      },
      feature3: {
        title: '合规保证',
        description: '专为ECSA监管机构设计',
      },
      card: {
        title: '系统访问',
        description: '登录以开始管理您的税务合规',
      },
      tabs: {
        login: '登录',
      },
      form: {
        emailLabel: '电子邮件',
        emailPlaceholder: 'user@company.com',
        passwordLabel: '密码',
        loginButton: '登录',
        forgotPassword: '忘记密码？',
      },
    },

    // Dashboard
    dashboard: {
      subtitle: '这是您的税务活动摘要。',
      upcomingDeadlines7Days: '即将到期的截止日期 (7天)',
      daysRemaining: '剩余 {days} 天',
      noUpcomingDeadlines: '未来7天内没有即将到期的截止日期。',
      noOverdueDocuments: '太棒了！没有逾期的文件。',
      export: '报告',
    },
    dashboardTitle: '欢迎使用 TaxControl ECSA',
    totalDocuments: '文件总数',
    upcomingDeadlines: '即将到期',
    overdueDocuments: '已逾期文件',
    completedTasks: '已完成任务',
    documentsByStatus: '按状态分类的文件',
    recentDocuments: '最近的文件',
    viewAll: '查看全部',
    file: '文件',
    overdueDaysAgo: '已逾期 {days} 天',

    // Document Status
    pending: '待办',
    completed: '已完成',
    overdue: '已逾期',
    documentStatus: {
      initialized: '已初始化',
      inProgress: '进行中',
    },

    // Documents Page
    documentsTitle: '文件管理',
    documentsSubtitle: '搜索、筛选和管理您的所有税务文件。',
    filterByCompany: '按公司筛选',
    filterByStatus: '按状态筛选',
    newDocument: '新文件',

    // Upload Page
    uploadTitle: '智能文件上传',
    uploadSubtitle: '拖放或选择文件，让AI提取关键信息。',
    dropzone: '将文件拖放到此处，或单击选择',
    fileTypes: '支持 PDF, Word, Excel, ZIP, 最大 10MB',
    analyzingFile: '正在分析文件...',
    analysisComplete: '分析完成',
    documentType: '文件类型',
    relevantDates: '相关日期',
    involvedParties: '相关方',
    summary: '摘要 (AI)',
    calculationType: '截止日期计算',
    businessDays: '工作日',
    calendarDays: '日历日',
    uploadPage: {
      title: '上传新文件',
      form: {
        authorityType: '机构类型',
        selectAuthorityType: '选择类型',
        authorityName: '机构名称',
        authorityNamePlaceholder: '例如 SRI Quito, Guayaquil市政府',
        documentTypePlaceholder: '例如 增值税申报, 营业执照',
        company: 'ECSA公司',
        selectCompany: '选择公司',
        notificationDate: '通知日期',
        deadlineDays: '截止天数',
        deadlineDaysPlaceholder: '例如 0-365',
        dayType: '日期类型',
        selectDayType: '选择日期类型',
        trackingId: '处理/公文编号',
        trackingIdPlaceholder: '例如 OF-SRI-2024-001234',
        documentTitle: '文件标题',
        documentTitlePlaceholder: '例如 增值税申报 - OF-001234',
        relatedDocument: '相关文件 (可选)',
        noRelatedDocument: '无相关文件',
        summaryPlaceholder: 'AI生成的摘要将显示在这里...',
        description: '描述 (可选)',
        descriptionPlaceholder: '描述文件内容或用途...',
      },
      validations: {
        authorityTypeRequired: '机构类型为必填项',
        companyRequired: '公司为必填项',
        notificationDateRequired: '通知日期为必填项',
        trackingIdRequired: '处理编号为必填项',
        documentTitleRequired: '文件标题为必填项',
        deadlineDaysRequired: '截止天数为必填项。',
        deadlineDaysInvalid: '必须是0到365之间的数字。',
      },
      toasts: {
        fileTooLargeTitle: '文件太大',
        fileTooLargeDescription: '请选择小于10MB的文件。',
        analysisCompleteDescription: 'AI已填写表单字段。',
        analysisErrorTitle: '分析错误',
        analysisErrorDescription: '无法从文档中提取信息。',
        documentProcessedTitle: '文件已处理',
        documentProcessedDescription: '文件已上传并处理：',
      },
      submitButton: '上传并处理',
    },
    
    // Alerts Page
    alertsTitle: '警报中心',
    alertsSubtitle: '管理您的通知并保持最新状态。',
    upcoming: '即将到来',
    system: '系统',
    alertsPage: {
      newDocuments: '新文件',
      upcomingDeadlines: '即将到期',
      overdueDocuments: '已逾期文件',
      noAlerts: '没有此类警报。',
    },

    // Admin Page
    adminTitle: '管理',
    adminSubtitle: '邀请和管理您的团队成员的角色和系统设置。',
    inviteUser: '邀请用户',
    inviteUserDialog: {
      title: '邀请新用户',
      description: '输入用户的电子邮件以向他们发送邀请。',
      email: '电子邮件',
      role: '角色',
      admin: '管理员',
      operator: '操作员',
      lector: '读者',
      sendInvite: '发送邀请'
    },
    usersTable: {
      name: '姓名',
      email: '电子邮件',
      role: '角色',
    },
    adminPage: {
      smtp: {
        title: '邮件配置 (SMTP)',
        description: '配置外部邮件服务器以发送自动通知。保存的配置必须作为环境变量应用于服务器。',
        host: 'SMTP 服务器 (Host)',
        port: '端口',
        user: '用户',
        password: '密码',
        security: '安全',
        securityNone: '无',
        saveButton: '保存配置',
        testButton: '测试连接',
        saveSuccessTitle: '配置已保存 (模拟)',
        saveSuccessDescription: '在生产环境中，这些值必须设置为环境变量。',
        testInProgressTitle: '正在测试连接...',
        testInProgressDescription: '正在向SMTP用户帐户发送测试电子邮件。',
        testSuccessTitle: '测试邮件已发送',
        testSuccessDescription: '请检查SMTP用户的收件箱以确认收到邮件。',
        testErrorTitle: '连接错误',
        testErrorDescription: '无法发送邮件。请检查服务器环境变量和日志。',
        appPassword: {
          title: '您是否使用带两步验证（2FA）的Gmail？',
          description: '如果是，您不能使用常规密码。您必须从您的谷歌帐户安全设置中生成一个 <strong>"应用密码"</strong> 并在此处使用。 <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener noreferrer" class="underline font-semibold">点击此处生成。</a>'
        }
      }
    },
     // Document Details Page
     documentDetails: {
      welcome: '欢迎',
      subtitle: '管理您的法律文件并保持合规性',
      documentIdLabel: '处理号',
      fileLabel: '文件',
      entryDateLabel: '录入日期',
      notificationDateLabel: '通知日期',
      dueDateLabel: '截止日期',
      enteredBy: '录入人',
      createdBy: '创建者',
      generalInfo: {
        title: '一般信息',
        documentType: '文件类型',
        notificationDate: '通知日期',
        fileSize: '文件大小',
        description: '描述',
      },
      deadlines: {
        title: '截止日期信息',
        grantedTerm: '授予期限',
        extractedDeadlines: '提取的截止日期',
        deadlinesIdentified: '个已识别的截止日期',
        calculatedDueDate: '计算出的截止日期',
      },
      aiSummary: {
        title: '文件摘要 (AI)',
        noSummary: '此文件无可用摘要。',
        editTitle: '编辑摘要',
        editDescription: '修改AI生成的摘要。',
      },
      activities: {
        title: '待办活动',
        addActivity: '添加活动',
        completedBy: '完成者',
        addTitle: '添加新活动'
      },
      responses: {
        title: '答复',
        addResponse: '输入答复',
        noResponses: '尚无登记的答复。',
        noResponsesHint: '点击“输入答复”以添加第一个。',
        responseDate: '答复日期',
        contactMethod: '联系方式',
        noAttachment: '无附件',
        recipientAuthority: '收件机构',
        notes: '备注',
        registeredBy: '登记人',
        dialog: {
          title: '输入新答复',
          description: '填写表格以登记新答复。',
          responseDate: '答复日期',
          recipientAuthority: '收件机构',
          selectAuthority: '选择机构',
          municipality: '市政',
          ministry: '部门',
          contactMethod: '联系方式',
          selectMethod: '选择方式',
          physicalWindow: '实体窗口',
          virtualWindow: '虚拟窗口',
          notes: '备注',
          notesPlaceholder: '添加相关备注或评论...',
          attachment: '附件',
          saveResponse: '保存答复'
        }
      },
    },

    priority: {
      low: '低',
      medium: '中',
      high: '高',
    }
  },
};

export type Translations = typeof translations.es;

    
    