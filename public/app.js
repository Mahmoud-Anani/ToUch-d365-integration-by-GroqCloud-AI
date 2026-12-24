(() => {
  'use strict';

  const LS_LANG = 'd365.lang';
  const LS_THEME = 'd365.theme';
  const LS_MODEL = 'd365.model';
  sessionStorage.removeItem('d365.apiKey');

  const I18N = {
    en: {
      skip: 'Skip to message input',
      scan_code: 'Scan a code',
      connect_phone: 'Connect phone',
      brand: 'Touch El-Zanouki',
      brand_sub: 'Business intelligence · El-Zenouki Group',
      close_sidebar: 'Close sidebar',
      open_sidebar: 'Open sidebar',
      new_chat: 'New conversation',
      history: 'History',
      workspace: 'Workspace',
      overview: 'Overview',
      recent_conversations: 'Recent conversations',
      data_connection: 'Data connection',
      refresh_conversations: 'Refresh conversations',
      metadata_loading: 'Loading metadata…',
      refresh_metadata: 'Refresh metadata',
      read_only_note: 'Read-only access. No ERP records can be changed.',
      subtitle_default: 'Live ERP insights for the Touch business',
      subtitle_messages: '{n} messages · updated {when}',
      empty_title: 'A clearer view of the Touch business',
      dashboard_kicker: 'D365 INTEGRATION',
      dashboard_cta: 'Ask your first question',
      workspace_status: 'Workspace status',
      workspace_status_hint: 'A live view of the tools behind your answers',
      read_only_badge: 'READ ONLY',
      erp_source: 'ERP source',
      ai_assistant: 'AI assistant',
      model_selector_label: 'AI model',
      model_text_only: 'This model is text-only. Image attachments are disabled.',
      model_text_only_badge: 'Text only',
      model_not_available: 'The selected model is not available on this device.',
      model_unavailable_badge: 'Unavailable',
      model_switch_failed: 'Could not load the available models.',
      business_catalog: 'Business catalog',
      status_checking: 'Checking…',
      status_configured: 'Configured',
      status_setup: 'Setup required',
      status_ready: 'Ready',
      status_unavailable: 'Unavailable',
      catalog_entities: '{n} queryable entities',
      start_with: 'Start with a question',
      suggestions_hint: 'Choose a topic to explore',
      empty_body:
        'Ask about products, stock, sales, purchasing, and more. Touch Business Intelligence checks live ERP data and shows where every answer comes from—without changing records.',
      empty_hint: 'Built around Touch appliances. Every business answer is grounded in live ERP data; partial results are clearly labelled.',
      message_label: 'Message',
      composer_placeholder: 'Ask about customers, inventory, purchase orders…',
      composer_hint: 'Enter to send · Shift+Enter for a new line',
      attach_image: 'Attach images or Excel files',
      image_remove: 'Remove attachment',
      image_unsupported: 'Only PNG, JPEG, WebP, GIF and Excel .xlsx/.xlsm files are supported.',
      image_too_large: 'Images must be at most 2 MB; Excel files at most 4 MB.',
      image_limit: 'You can attach at most 3 images per message.',
      excel_limit: 'You can attach at most 2 Excel files per message.',
      attachment_limit: 'You can attach at most 5 files per message.',
      excel_attachment: 'Spreadsheet',
      excel_truncated: 'First rows only',
      stop: 'Stop',
      send: 'Send message',
      disclaimer: 'Touch Business Intelligence · Read-only access. Verify important business figures before acting on them.',
      working: 'Working…',
      thinking: 'Thinking...',
      cancel: 'Cancel',
      confirm: 'Confirm',
      delete: 'Delete',
      rename: 'Rename',
      delete_title: 'Delete conversation?',
      delete_body: 'This removes the conversation history for this user. It cannot be undone.',
      rename_title: 'Rename conversation',
      rename_body: 'Choose a short title for this conversation.',
      no_conversations: 'No conversations yet',
      metadata_ready: 'Metadata ready · {n} queryable entities',
      metadata_stale: 'Metadata ready · stale cache',
      metadata_unavailable: 'Metadata unavailable',
      d365_not_configured: 'ERP connection not configured',
      d365_setup_required:
        'Live ERP answers are unavailable. Set D365_BASE_URL to your real environment and verify or clear D365_SCOPE in the server .env file.',
      metadata_refreshed: 'Business data catalog refreshed.',
      refreshing_metadata: 'Refreshing metadata… this can take a minute.',
      conversations_refreshed: 'Conversation list refreshed.',
      stopped: 'Generation stopped.',
      network_error: 'Unable to reach the server. Check your connection and try again.',
      request_failed: 'The request failed.',
      wait: 'Please wait for the current answer to finish.',
      no_response: 'The server returned no answer. Please try again.',
      failed_answer: 'The assistant could not complete this answer.',
      show_all: 'Show all {n} rows',
      truncated_rows: 'Showing {shown} of {total} rows returned.',
      partial_data: 'Partial data',
      complete_data: 'Complete',
      sources: 'Data sources ({n})',
      source_rows: '{n} row(s)',
      source_filter: 'Filter: {filter}',
      source_more: 'Operation: {operation}',
      rows_returned: '{n} of {total} matching rows',
      yes: 'Yes',
      no: 'No',
      meta_duration: '{s}s',
      meta_tools: 'Tools: {tools}',
      meta_tokens: '{n} tokens',
      phase_thinking: 'Thinking...',
      phase_understanding: 'Understanding the question',
      phase_searching_entities: 'Finding relevant business data',
      phase_reading_metadata: 'Checking the available business information',
      phase_querying_d365: 'Retrieving business data',
      phase_analyzing_data: 'Analyzing business data',
      phase_preparing_response: 'Preparing the response',
      phase_completed: 'Completed',
      suggestion_1_title: 'Touch product range',
      suggestion_1_desc: 'Find appliance products and their live details',
      suggestion_1_prompt: 'Show me the Touch appliance products currently listed in our ERP.',
      suggestion_2_title: 'Stock by warehouse',
      suggestion_2_desc: 'See available product quantities at each location',
      suggestion_2_prompt: 'What Touch product stock is available by warehouse?',
      suggestion_3_title: 'Sales performance',
      suggestion_3_desc: 'Review recent appliance orders and sales',
      suggestion_3_prompt: 'Summarize recent Touch appliance sales using the available ERP data.',
      suggestion_4_title: 'Purchasing overview',
      suggestion_4_desc: 'Explore open orders and supplier activity',
      suggestion_4_prompt: 'Show open purchase orders for the Touch business.',
      ai_not_configured: 'The AI service is unavailable. Please try again shortly.',
      error_code: 'Error: {code}',
      error_ai_model: 'The local AI model could not complete this answer. Please try again.',
      error_connectivity: 'The local AI service is unreachable. Check that Ollama is running.',
      error_auth: 'ERP authentication failed. Reconnect the ERP account and try again.',
      error_erp: 'Live ERP data could not be retrieved. Check the ERP connection and try again.',
      error_evidence: 'Verified ERP evidence was not available for that question. Please rephrase it.',
      error_retrieval: 'The required business data could not be retrieved. Please try again.',
      offline: 'Offline',
      online: 'Online',
      nav_dashboard: 'Dashboard',
      nav_spreadsheet: 'Excel table',
      spreadsheet_nav_badge: 'Focus',
      nav_chat: 'Chat',
      scan_model_label: 'Table or model',
      device_model_label: 'Table or D365 model for scanned codes',
      sidebar_label: 'Workspace navigation',
      conversations: 'Conversations',
      view_dashboard_title: 'D365 Integration Dashboard',
      view_dashboard_subtitle: 'Live Dynamics 365 · Analysis &amp; System Modules',
      view_chat_title: 'Conversations',
      view_chat_subtitle: 'Ask questions about your D365 business data',
      dashboard_title: 'Live Dynamics 365 data, one clear view',
      data_source_label: 'Data source',
      data_source_live: 'Live system',
      data_source_staging: 'Staging snapshot',
      data_source_switch_aria: 'Use staging snapshot',
      data_source_switching: 'Switching data source…',
      data_source_unavailable: 'Staging snapshot unavailable',
      data_source_switched: 'Data source changed.',
      dashboard_body:
        'Live Dynamics 365 analysis and read-only records from the integration map, presented in one bilingual workspace.',
      dashboard_updated: 'Updated {when}',
      dashboard_loading: 'Loading dashboard…',
      dashboard_refreshed: 'Dashboard refreshed.',
      refresh: 'Refresh',
      refreshing: 'Refreshing…',
      open_chat: 'Ask a question',
      analysis_title: 'D365 data analysis',
      analysis_hint: 'Live counts and breakdowns from the entities used by the assistant',
      analysis_unavailable: 'Analysis unavailable.',
      analysis_groups: '{n} groups',
      analysis_scanned: '{n} records scanned',
      analysis_partial: 'Partial scan',
      analysis_top_share: 'Top {key} · {pct}%',
      chart_bar: 'Bars',
      chart_donut: 'Donut',
      chart_column: 'Columns',
      chart_sort_top: 'Top',
      chart_sort_name: 'A–Z',
      chart_sort_value: 'Value',
      chart_drill_hint: 'Select a bar to drill down',
      chart_drill_back: 'Back',
      chart_drill_loading: 'Loading details…',
      chart_drill_of: '{key} · details',
      chart_drill_by: 'Grouped by {field}',
      analysis_selected: 'Selected {key} · {n} · {pct}%',
      decision_ratio_title: 'Sales vs returns',
      decision_ratio_caption: '{returns} return orders out of {sales} sales orders',
      decision_sales_label: 'Sales',
      decision_returns_label: 'Returns',
      decision_view_sales: 'View sales orders',
      decision_view_returns: 'View return orders',
      decision_insight_high: 'Action: return rate is high — review the return reasons below.',
      decision_insight_watch: 'Watch: return rate is elevated.',
      decision_insight_low: 'Healthy: return rate is low.',
      decision_insight_unknown: 'Return rate unavailable — sales or returns could not be counted.',
      kpi_empty: 'Module counts are not available yet.',
      kpi_unavailable: 'Unavailable',
      modules_title: 'System modules',
      modules_hint: 'Browse read-only records from the integration map entities',
      modules_available: '{available} of {total} modules available',
      module_state_ok: 'Available',
      module_state_unavailable: 'Unavailable',
      module_records: '{n} records',
      module_records_unknown: 'Records',
      module_browse: 'Browse',
      module_search_label: 'Search records',
      module_search_placeholder: 'Search by record ID (comma or line separated)…',
      search: 'Search',
      clear: 'Clear',
      previous: 'Previous',
      next: 'Next',
      first: 'First page',
      last: 'Last page',
      pagination_label: 'Records pagination',
      page_size_label: 'Rows per page',
      page_label: 'Page {n}',
      select_all_page: 'Select all rows on this page',
      select_row: 'Select row {n}',
      selected_count: '{n} selected',
      export_selected: 'Export Excel',
      exporting: 'Exporting…',
      clear_selection: 'Clear selection',
      export_done: 'Exported {n} rows to Excel.',
      export_failed: 'The export could not be completed.',
      export_limit: 'You can export at most {n} rows at a time.',
      page_info: '{from}–{to} of {total}',
      page_info_unknown: '{from}–{to}',
      module_loading: 'Loading records…',
      module_no_records: 'No records found.',
      module_search_hint: 'Search is not available for this module.',
      module_records_error: 'Records could not be loaded.',
      module_total_unknown: 'Total unavailable',
      view_spreadsheet_title: 'Excel table',
      view_spreadsheet_subtitle: 'Upload a workbook, scan codes to filter, select rows, and export them in the original column order.',
      spreadsheet_kicker: 'SPREADSHEET',
      spreadsheet_choose_file: 'Choose Excel file',
      spreadsheet_replace_file: 'Replace file',
      spreadsheet_upload_hint: 'Upload an .xlsx or .xlsm workbook. The first sheet with data is used automatically; hidden or empty sheets are ignored.',
      spreadsheet_uploading: 'Reading spreadsheet…',
      spreadsheet_upload_done: 'Loaded {n} rows from {name}.',
      spreadsheet_sheet_notice: 'Using sheet "{name}"; {n} other sheet(s) were skipped.',
      spreadsheet_upload_error: 'The spreadsheet could not be loaded.',
      spreadsheet_file_type: 'Choose an .xlsx or .xlsm file.',
      spreadsheet_file_too_large: 'Spreadsheets must be at most 64 MB.',
      spreadsheet_records: '{n} rows',
      spreadsheet_truncated: 'Showing only the first rows or columns of the sheet.',
      spreadsheet_no_table: 'Upload an Excel file first.',
      spreadsheet_no_rows: 'The sheet has no data rows.',
      spreadsheet_no_match: 'No rows match the scanned codes.',
      spreadsheet_scan_label: 'Scanned codes',
      spreadsheet_scan_placeholder: 'Scanned codes (comma or line separated)…',
      spreadsheet_scan_column: 'Scan in',
      spreadsheet_scan_all: 'All columns',
      spreadsheet_scan_target: 'Uploaded Excel table',
      spreadsheet_scan_active: 'Matching {n} scanned code(s) by exact value.',
      spreadsheet_pagination_label: 'Excel table pagination',
      clear_filter: 'Clear filter',
      close: 'Close',
      sign_out: 'Sign out',
      signed_in_as: 'Signed in as {name}',
      session_expired: 'Your session expired. Please sign in again.',
      category_sales: 'Sales',
      category_procurement: 'Procurement',
      category_finance: 'Finance',
      category_organization: 'Organization',
      status_ok: 'Live',
      status_partial: 'Partial',
      nav_intelligence: 'Intelligence Center',
      intelligence_nav_badge: 'AI',
      view_intelligence_title: 'Manufacturing Intelligence Center',
      view_intelligence_subtitle: 'Live D365 ERP · Optimization, prediction, leakage, assistants and reports',
      leakage_title: 'Financial Leakage Detector',
      leakage_hint: 'Deterministic, read-only detection of margin, cost, and inventory leakage signals from D365 data.',
      leakage_from: 'From',
      leakage_to: 'To',
      leakage_compare_from: 'Compare from',
      leakage_compare_to: 'Compare to',
      leakage_company: 'Company',
      leakage_apply: 'Apply',
      leakage_reset: 'Reset',
      leakage_estimated: 'estimated',
      leakage_kpi_exposure: 'Identified exposure',
      leakage_kpi_exposure_meta: 'Estimated financial exposure across detected signals',
      leakage_kpi_issues: 'Detected issues',
      leakage_kpi_issues_meta: 'Total leakage signals in the selected period',
      leakage_kpi_high_risk: 'High risk',
      leakage_kpi_high_risk_meta: 'Critical or high severity findings',
      leakage_kpi_margin: 'Declining margins',
      leakage_kpi_margin_meta: 'Products with falling margin',
      leakage_kpi_purchase: 'Purchase anomalies',
      leakage_kpi_purchase_meta: 'Unusual purchase cost increases',
      leakage_kpi_customers: 'Low-profit customers',
      leakage_kpi_customers_meta: 'Customers with low profitability',
      leakage_kpi_production: 'Cost overruns',
      leakage_kpi_production_meta: 'Production orders above estimated cost',
      leakage_kpi_inventory: 'Inefficient stock',
      leakage_kpi_inventory_meta: 'Inventory items with excess or slow movement',
      leakage_issues: 'Issues',
      leakage_high_risk: 'High risk',
      leakage_exposure: 'Exposure',
      leakage_col_category: 'Category',
      leakage_col_affected: 'Affected',
      leakage_col_current: 'Current',
      leakage_col_prev: 'Previous / benchmark',
      leakage_col_impact: 'Impact',
      leakage_col_variance: 'Variance',
      leakage_col_severity: 'Severity',
      leakage_no_issues: 'No leakage issues detected for these filters.',
      leakage_unavailable: 'Leakage data is currently unavailable.',
      leakage_detected_at: 'Detected at',
      leakage_source_records: 'Source records',
      leakage_issue: 'Leakage issue',
      modal_close: 'Close',
    },
    ar: {
      data_source_label: 'مصدر البيانات',
      data_source_live: 'النظام المباشر',
      data_source_staging: 'نسخة التجهيز',
      data_source_switch_aria: 'استخدام نسخة التجهيز',
      data_source_switching: 'جارٍ تغيير مصدر البيانات…',
      data_source_unavailable: 'نسخة التجهيز غير متاحة',
      data_source_switched: 'تم تغيير مصدر البيانات.',
      skip: 'انتقل إلى حقل الرسالة',
      scan_code: 'مسح رمز',
      connect_phone: 'توصيل الهاتف',
      brand: 'Touch El-Zanouki',
      brand_sub: 'ذكاء الأعمال · مجموعة الزنوكي',
      close_sidebar: 'إغلاق الشريط الجانبي',
      open_sidebar: 'فتح الشريط الجانبي',
      new_chat: 'محادثة جديدة',
      history: 'السجل',
      workspace: 'مساحة العمل',
      overview: 'نظرة عامة',
      recent_conversations: 'المحادثات الأخيرة',
      data_connection: 'اتصال البيانات',
      refresh_conversations: 'تحديث المحادثات',
      metadata_loading: 'جارٍ تحميل البيانات الوصفية…',
      refresh_metadata: 'تحديث البيانات الوصفية',
      read_only_note: 'وصول للقراءة فقط. لا يمكن تعديل أي سجلات في النظام.',
      subtitle_default: 'رؤى مباشرة من نظام ERP لأعمال Touch',
      subtitle_messages: '{n} رسالة · آخر تحديث {when}',
      empty_title: 'رؤية أوضح لأعمال Touch',
      dashboard_kicker: 'تكامل D365',
      dashboard_cta: 'اطرح سؤالك الأول',
      workspace_status: 'حالة مساحة العمل',
      workspace_status_hint: 'عرض مباشر للأدوات التي تدعم إجاباتك',
      read_only_badge: 'للقراءة فقط',
      erp_source: 'مصدر ERP',
      ai_assistant: 'المساعد الذكي',
      model_selector_label: 'نموذج الذكاء الاصطناعي',
      model_text_only: 'هذا النموذج يعمل بالنصوص فقط، لذا تم تعطيل إرفاق الصور.',
      model_text_only_badge: 'نصوص فقط',
      model_not_available: 'النموذج المحدد غير متاح على هذا الجهاز.',
      model_unavailable_badge: 'غير متاح',
      model_switch_failed: 'تعذر تحميل النماذج المتاحة.',
      business_catalog: 'فهرس الأعمال',
      status_checking: 'جارٍ التحقق…',
      status_configured: 'تم الإعداد',
      status_setup: 'الإعداد مطلوب',
      status_ready: 'جاهز',
      status_unavailable: 'غير متاح',
      catalog_entities: '{n} كيان قابل للاستعلام',
      start_with: 'ابدأ بسؤال',
      suggestions_hint: 'اختر موضوعاً لاستكشافه',
      empty_body:
        'اسأل عن المنتجات والمخزون والمبيعات والمشتريات وغيرها. يتحقق ذكاء أعمال Touch من بيانات النظام الفعلية ويوضح مصدر كل إجابة دون تعديل أي سجل.',
      empty_hint: 'مخصص لأعمال أجهزة Touch. كل إجابة عن الأعمال تستند إلى بيانات ERP مباشرة، وتُوضّح النتائج الجزئية.',
      message_label: 'الرسالة',
      composer_placeholder: 'اسأل عن العملاء، المخزون، أوامر الشراء…',
      composer_hint: 'Enter للإرسال · Shift+Enter لسطر جديد',
      attach_image: 'إرفاق صور أو ملفات Excel',
      image_remove: 'إزالة المرفق',
      image_unsupported: 'الملفات المدعومة هي PNG و JPEG و WebP و GIF وملفات Excel بصيغة xlsx/xlsm فقط.',
      image_too_large: 'يجب ألا تتجاوز الصورة 2 ميجابايت وملف Excel 4 ميجابايت.',
      image_limit: 'يمكنك إرفاق 3 صور كحد أقصى في الرسالة.',
      excel_limit: 'يمكنك إرفاق ملفي Excel كحد أقصى في الرسالة.',
      attachment_limit: 'يمكنك إرفاق 5 ملفات كحد أقصى في الرسالة.',
      excel_attachment: 'جدول بيانات',
      excel_truncated: 'الصفوف الأولى فقط',
      stop: 'إيقاف',
      send: 'إرسال الرسالة',
      disclaimer: 'ذكاء أعمال Touch · وصول للقراءة فقط. تحقق من الأرقام المهمة قبل اتخاذ أي إجراء.',
      working: 'جارٍ العمل…',
      thinking: 'جارٍ التفكير...',
      cancel: 'إلغاء',
      confirm: 'تأكيد',
      delete: 'حذف',
      rename: 'إعادة تسمية',
      delete_title: 'حذف المحادثة؟',
      delete_body: 'سيتم حذف سجل هذه المحادثة لهذا المستخدم. لا يمكن التراجع.',
      rename_title: 'إعادة تسمية المحادثة',
      rename_body: 'اختر عنواناً قصيراً لهذه المحادثة.',
      no_conversations: 'لا توجد محادثات بعد',
      metadata_ready: 'البيانات الوصفية جاهزة · {n} كيان قابل للاستعلام',
      metadata_stale: 'البيانات الوصفية جاهزة · نسخة قديمة',
      metadata_unavailable: 'البيانات الوصفية غير متاحة',
      d365_not_configured: 'لم يتم إعداد اتصال نظام ERP',
      d365_setup_required:
        'إجابات ERP المباشرة غير متاحة. اضبط D365_BASE_URL على عنوان بيئتك الفعلي، وتحقق من D365_SCOPE أو اتركه فارغاً في ملف .env على الخادم.',
      metadata_refreshed: 'تم تحديث فهرس بيانات الأعمال.',
      refreshing_metadata: 'جارٍ تحديث البيانات الوصفية… قد يستغرق دقيقة.',
      conversations_refreshed: 'تم تحديث قائمة المحادثات.',
      stopped: 'تم إيقاف التوليد.',
      network_error: 'تعذر الوصول إلى الخادم. تحقق من الاتصال وحاول مجدداً.',
      request_failed: 'فشل الطلب.',
      wait: 'يرجى الانتظار حتى انتهاء الإجابة الحالية.',
      no_response: 'لم يُرجع الخادم أي إجابة. حاول مجدداً.',
      failed_answer: 'تعذر على المساعد إكمال هذه الإجابة.',
      show_all: 'عرض كل الصفوف ({n})',
      truncated_rows: 'يتم عرض {shown} من {total} صفاً.',
      partial_data: 'بيانات جزئية',
      complete_data: 'كامل',
      sources: 'مصادر البيانات ({n})',
      source_rows: '{n} صف',
      source_filter: 'تصفية: {filter}',
      source_more: 'العملية: {operation}',
      rows_returned: '{n} من {total} صف مطابق',
      yes: 'نعم',
      no: 'لا',
      meta_duration: '{s} ثانية',
      meta_tools: 'الأدوات: {tools}',
      meta_tokens: '{n} رمز',
      phase_thinking: 'جارٍ التفكير...',
      phase_understanding: 'فهم السؤال',
      phase_searching_entities: 'البحث في بيانات الأعمال المناسبة',
      phase_reading_metadata: 'التحقق من معلومات الأعمال المتاحة',
      phase_querying_d365: 'استرجاع بيانات الأعمال',
      phase_analyzing_data: 'تحليل بيانات الأعمال',
      phase_preparing_response: 'إعداد الإجابة',
      phase_completed: 'اكتمل',
      suggestion_1_title: 'منتجات Touch',
      suggestion_1_desc: 'اكتشف أجهزة المنزل وبياناتها الحالية',
      suggestion_1_prompt: 'اعرض منتجات أجهزة Touch المنزلية المسجلة حالياً في نظام ERP.',
      suggestion_2_title: 'المخزون حسب المخزن',
      suggestion_2_desc: 'تعرف على كميات المنتجات المتاحة في كل موقع',
      suggestion_2_prompt: 'ما مخزون منتجات Touch المتاح في كل مخزن؟',
      suggestion_3_title: 'أداء المبيعات',
      suggestion_3_desc: 'راجع طلبات ومبيعات الأجهزة الحديثة',
      suggestion_3_prompt: 'لخص أحدث مبيعات أجهزة Touch بناءً على بيانات ERP المتاحة.',
      suggestion_4_title: 'نظرة على المشتريات',
      suggestion_4_desc: 'تابع أوامر الشراء المفتوحة وحركة الموردين',
      suggestion_4_prompt: 'اعرض أوامر الشراء المفتوحة الخاصة بأعمال Touch.',
      ai_not_configured: 'خدمة الذكاء الاصطناعي غير متاحة. يرجى المحاولة مرة أخرى قريبًا.',
      error_code: 'خطأ: {code}',
      error_ai_model: 'تعذر على النموذج المحلي إكمال هذه الإجابة. يرجى المحاولة مجدداً.',
      error_connectivity: 'تعذر الوصول إلى خدمة الذكاء الاصطناعي المحلية. تحقق من تشغيل Ollama.',
      error_auth: 'فشلت مصادقة نظام ERP. أعد ربط حساب ERP وحاول مجدداً.',
      error_erp: 'تعذر استرجاع بيانات ERP المباشرة. تحقق من اتصال ERP وحاول مجدداً.',
      error_evidence: 'لم تتوفر أدلة ERP موثّقة لهذا السؤال. يرجى إعادة صياغته.',
      error_retrieval: 'تعذر استرجاع بيانات الأعمال المطلوبة. يرجى المحاولة مجدداً.',
      offline: 'غير متصل',
      online: 'متصل',
      nav_dashboard: 'لوحة المعلومات',
      nav_spreadsheet: 'جدول Excel',
      spreadsheet_nav_badge: 'مميز',
      nav_chat: 'المحادثة',
      scan_model_label: 'الجدول أو النموذج',
      device_model_label: 'الجدول أو نموذج D365 للرموز الممسوحة',
      sidebar_label: 'التنقل في مساحة العمل',
      conversations: 'المحادثات',
      view_dashboard_title: 'لوحة تكامل D365',
      view_dashboard_subtitle: 'بيانات D365 المباشرة · التحليل ووحدات النظام',
      view_chat_title: 'المحادثات',
      view_chat_subtitle: 'اسأل عن بيانات أعمال D365',
      dashboard_title: 'رؤية واحدة واضحة للأعمال',
      dashboard_body:
        'تحليل مباشر من Dynamics 365 وسجلات للقراءة فقط من خريطة التكامل، في مساحة عمل واحدة ثنائية اللغة.',
      dashboard_updated: 'آخر تحديث {when}',
      dashboard_loading: 'جارٍ تحميل لوحة المعلومات…',
      dashboard_refreshed: 'تم تحديث لوحة المعلومات.',
      refresh: 'تحديث',
      refreshing: 'جارٍ التحديث…',
      open_chat: 'اطرح سؤالاً',
      analysis_title: 'تحليل بيانات D365',
      analysis_hint: 'أعداد وتحليلات مباشرة من الكيانات التي يستخدمها المساعد',
      analysis_unavailable: 'التحليل غير متاح.',
      analysis_groups: '{n} مجموعة',
      analysis_scanned: 'تم فحص {n} سجل',
      analysis_partial: 'فحص جزئي',
      analysis_top_share: 'الأعلى: {key} · {pct}%',
      chart_bar: 'القضبان',
      chart_donut: 'دائري',
      chart_column: 'الأعمدة',
      chart_sort_top: 'الأعلى',
      chart_sort_name: 'أبجدي',
      chart_sort_value: 'القيمة',
      chart_drill_hint: 'اختر قضباً لعرض التفاصيل',
      chart_drill_back: 'رجوع',
      chart_drill_loading: 'جارٍ تحميل التفاصيل…',
      chart_drill_of: '{key} · التفاصيل',
      chart_drill_by: 'مجمّع حسب {field}',
      analysis_selected: 'المحدد {key} · {n} · {pct}%',
      decision_ratio_title: 'المبيعات مقابل المرتجعات',
      decision_ratio_caption: '{returns} أمر مرتجع من أصل {sales} أمر بيع',
      decision_sales_label: 'المبيعات',
      decision_returns_label: 'المرتجعات',
      decision_view_sales: 'عرض أوامر البيع',
      decision_view_returns: 'عرض أوامر المرتجع',
      decision_insight_high: 'إجراء: معدل المرتجعات مرتفع — راجع أسباب المرتجعات أدناه.',
      decision_insight_watch: 'متابعة: معدل المرتجعات مرتفع قليلاً.',
      decision_insight_low: 'جيد: معدل المرتجعات منخفض.',
      decision_insight_unknown: 'معدل المرتجعات غير متاح — تعذّر عدّ المبيعات أو المرتجعات.',
      kpi_empty: 'أعداد الوحدات غير متاحة بعد.',
      kpi_unavailable: 'غير متاح',
      modules_title: 'وحدات النظام',
      modules_hint: 'استعرض سجلات للقراءة فقط من كيانات خريطة التكامل',
      modules_available: '{available} من {total} وحدة متاحة',
      module_state_ok: 'متاح',
      module_state_unavailable: 'غير متاح',
      module_records: '{n} سجل',
      module_records_unknown: 'السجلات',
      module_browse: 'استعراض',
      module_search_label: 'البحث في السجلات',
      module_search_placeholder: 'ابحث بمعرّف السجل (مفصولة بفاصلة أو سطر)…',
      search: 'بحث',
      clear: 'مسح',
      previous: 'السابق',
      next: 'التالي',
      first: 'الصفحة الأولى',
      last: 'الصفحة الأخيرة',
      pagination_label: 'ترقيم صفحات السجلات',
      page_size_label: 'عدد الصفوف في الصفحة',
      page_label: 'الصفحة {n}',
      select_all_page: 'تحديد كل الصفوف في هذه الصفحة',
      select_row: 'تحديد الصف {n}',
      selected_count: 'تم تحديد {n}',
      export_selected: 'تصدير إلى Excel',
      exporting: 'جارٍ التصدير…',
      clear_selection: 'إلغاء التحديد',
      export_done: 'تم تصدير {n} صف إلى Excel.',
      export_failed: 'تعذّر إكمال التصدير.',
      export_limit: 'يمكنك تصدير {n} صف كحد أقصى في المرة الواحدة.',
      page_info: '{from}–{to} من {total}',
      page_info_unknown: '{from}–{to}',
      module_loading: 'جارٍ تحميل السجلات…',
      module_no_records: 'لا توجد سجلات.',
      module_search_hint: 'البحث غير متاح لهذه الوحدة.',
      module_records_error: 'تعذر تحميل السجلات.',
      module_total_unknown: 'الإجمالي غير متاح',
      view_spreadsheet_title: 'جدول Excel',
      view_spreadsheet_subtitle: 'ارفع ملف جدول، وصفِ الرموز لتصفية البيانات، ثم حدد الصفوف وصدّرها بترتيب الأعمدة الأصلي.',
      spreadsheet_kicker: 'جدول بيانات',
      spreadsheet_choose_file: 'اختر ملف Excel',
      spreadsheet_replace_file: 'استبدال الملف',
      spreadsheet_upload_hint: 'ارفع ملف .xlsx أو .xlsm. تُستخدم أول ورقة تحتوي بيانات تلقائيًا، وتُتجاهل الأوراق المخفية أو الفارغة.',
      spreadsheet_uploading: 'جارٍ قراءة الجدول…',
      spreadsheet_upload_done: 'تم تحميل {n} صف من {name}.',
      spreadsheet_sheet_notice: 'يتم استخدام الورقة "{name}"؛ تم تخطي {n} ورقة أخرى.',
      spreadsheet_upload_error: 'تعذّر تحميل الجدول.',
      spreadsheet_file_type: 'اختر ملف .xlsx أو .xlsm.',
      spreadsheet_file_too_large: 'يجب ألا يتجاوز حجم الجدول 64 ميغابايت.',
      spreadsheet_records: '{n} صف',
      spreadsheet_truncated: 'يُعرض أول الصفوف أو الأعمدة فقط من الورقة.',
      spreadsheet_no_table: 'ارفع ملف Excel أولاً.',
      spreadsheet_no_rows: 'لا توجد صفوف بيانات في الورقة.',
      spreadsheet_no_match: 'لا توجد صفوف مطابقة للرموز الممسوحة.',
      spreadsheet_scan_label: 'الرموز الممسوحة',
      spreadsheet_scan_placeholder: 'الرموز الممسوحة (مفصولة بفاصلة أو سطر)…',
      spreadsheet_scan_column: 'البحث المسح في',
      spreadsheet_scan_all: 'كل الأعمدة',
      spreadsheet_scan_target: 'جدول Excel المرفوع',
      spreadsheet_scan_active: 'تتم مطابقة {n} رمزًا ممسوحًا بالتطابق التام.',
      spreadsheet_pagination_label: 'ترقيم صفحات جدول Excel',
      clear_filter: 'إزالة التصفية',
      close: 'إغلاق',
      sign_out: 'تسجيل الخروج',
      signed_in_as: 'مسجل الدخول باسم {name}',
      session_expired: 'انتهت جلستك. يرجى تسجيل الدخول مجدداً.',
      category_sales: 'المبيعات',
      category_procurement: 'المشتريات',
      category_finance: 'المالية',
      category_organization: 'التنظيم',
      status_ok: 'مباشر',
      status_partial: 'جزئي',
      nav_intelligence: 'مركز الذكاء',
      intelligence_nav_badge: 'ذكاء',
      view_intelligence_title: 'مركز ذكاء التصنيع',
      view_intelligence_subtitle: 'بيانات D365 المباشرة · التحسين والتنبؤ والتسرب والمساعدون والتقارير',
      leakage_title: 'كاشف التسرب المالي',
      leakage_hint: 'رصد حتمي للقراءة فقط لإشارات تسرب الهوامش والتكاليف والمخزون من بيانات D365.',
      leakage_from: 'من',
      leakage_to: 'إلى',
      leakage_compare_from: 'مقارنة من',
      leakage_compare_to: 'مقارنة إلى',
      leakage_company: 'الشركة',
      leakage_apply: 'تطبيق',
      leakage_reset: 'إعادة تعيين',
      leakage_estimated: 'تقديري',
      leakage_kpi_exposure: 'التعرض المالي المحدد',
      leakage_kpi_exposure_meta: 'التعرض المالي التقديري عبر الإشارات المكتشفة',
      leakage_kpi_issues: 'المشكلات المكتشفة',
      leakage_kpi_issues_meta: 'إجمالي إشارات التسرب في الفترة المحددة',
      leakage_kpi_high_risk: 'عالية الخطورة',
      leakage_kpi_high_risk_meta: 'النتائج الحرجة أو عالية الخطورة',
      leakage_kpi_margin: 'تراجع الهوامش',
      leakage_kpi_margin_meta: 'المنتجات التي انخفض هامشها',
      leakage_kpi_purchase: 'شذوذ المشتريات',
      leakage_kpi_purchase_meta: 'زيادات غير معتادة في تكلفة الشراء',
      leakage_kpi_customers: 'عملاء منخفضو الربحية',
      leakage_kpi_customers_meta: 'العملاء ذوو الربحية المنخفضة',
      leakage_kpi_production: 'تجاوزات التكلفة',
      leakage_kpi_production_meta: 'أوامر إنتاج تجاوزت التكلفة المقدرة',
      leakage_kpi_inventory: 'مخزون غير كفء',
      leakage_kpi_inventory_meta: 'أصناف المخزون الفائض أو بطيئة الحركة',
      leakage_issues: 'المشكلات',
      leakage_high_risk: 'عالية الخطورة',
      leakage_exposure: 'التعرض',
      leakage_col_category: 'الفئة',
      leakage_col_affected: 'العنصر المتأثر',
      leakage_col_current: 'الحالي',
      leakage_col_prev: 'السابق / المرجع',
      leakage_col_impact: 'الأثر',
      leakage_col_variance: 'الانحراف',
      leakage_col_severity: 'الخطورة',
      leakage_no_issues: 'لم تُكتشف إشارات تسرب لهذه الفلاتر.',
      leakage_unavailable: 'بيانات التسرب غير متاحة حالياً.',
      leakage_detected_at: 'وقت الرصد',
      leakage_source_records: 'السجلات المصدرية',
      leakage_issue: 'إشارة تسرب',
      modal_close: 'إغلاق',
    },
  };

  const SUGGESTIONS = [
    { key: '1', icon: '🛒' },
    { key: '2', icon: '📦' },
    { key: '3', icon: '🤝' },
    { key: '4', icon: '📊' },
  ];

  const ICONS = {
    pencil:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4l10-10-4-4L4 16z"></path><path d="m13.5 6.5 4 4"></path></svg>',
    trash:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"></path></svg>',
    assistant:
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5z"></path><path d="M4 7.5 12 12l8-4.5M12 12v9"></path></svg>',
  };

  const state = {
    lang: localStorage.getItem(LS_LANG) || (String(navigator.language || 'en').toLowerCase().startsWith('ar') ? 'ar' : 'en'),
    theme: localStorage.getItem(LS_THEME) || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
    view: 'dashboard',
    user: null,
    redirecting: false,
    conversations: [],
    conversationsLoaded: false,
    conversationsLoading: false,
    current: null,
    sending: false,
    abort: null,
    pendingAttachments: [],
    statusSteps: [],
    health: null,
    aiModels: [],
    aiModel: null,
    aiModelEntry: null,
    dashboard: {
      overview: null,
      analysis: null,
      modules: null,
      financialLeakage: null,
      financialLeakageError: null,
      loading: false,
      loaded: false,
      error: null,
      refreshedAt: null,
    },
    dataSource: { mode: 'live', stagingAvailable: false, switching: false },
    leakageFilters: {
      dateFrom: '',
      dateTo: '',
      compareDateFrom: '',
      compareDateTo: '',
      company: '',
    },
    activeModule: null,
    records: {
      loading: false,
      error: null,
      search: '',
      scan: false,
      top: 25,
      skip: 0,
      data: null,
      selected: new Map(),
      rowByKey: new Map(),
      exporting: false,
    },
    spreadsheet: {
      loading: false,
      error: null,
      table: null,
      search: '',
      scan: false,
      scanColumn: 'all',
      top: 25,
      skip: 0,
      selected: new Map(),
      rowByKey: new Map(),
      exporting: false,
    },
    modal: null,
    modalBusy: false,
    lastFocus: null,
    toastTimer: null,
    scannerControls: null,
    scannerGeneration: 0,
    deviceConnection: null,
    deviceConnectionEvents: null,
    deviceCountdownTimer: null,
    deviceReconnectTimer: null,
    deviceReconnectDelay: 500,
  };

  const $ = (id) => document.getElementById(id);

  let moduleSearchTimer = null;
  let moduleRecordsRequestId = 0;
  const MAX_EXPORT_ROWS = 1_000;
  const SPREADSHEET_MAX_BYTES = 64 * 1024 * 1024;
  const UPLOAD_SCAN_MODEL_ID = 'uploaded-sheet';
  const MODULE_CACHE_TTL_MS = 60_000;
  const MODULE_PRELOAD_CONCURRENCY = 3;
  const moduleRecordsCache = new Map();
  const moduleRecordsInFlight = new Map();

  function recordsCacheKey(moduleId, request) {
    return `${moduleId}|${request.search || ''}|${request.top}|${request.skip}|${request.scan ? '1' : '0'}`;
  }

  function cachedModuleRecords(moduleId, request) {
    const key = recordsCacheKey(moduleId, request);
    const entry = moduleRecordsCache.get(key);
    if (!entry) return null;
    if (Date.now() - entry.at > MODULE_CACHE_TTL_MS) {
      moduleRecordsCache.delete(key);
      return null;
    }
    return entry.data;
  }

  function rememberModuleRecords(moduleId, request, data) {
    moduleRecordsCache.set(recordsCacheKey(moduleId, request), { data, at: Date.now() });
  }

  function freshRecordsState() {
    return {
      loading: false,
      error: null,
      search: '',
      scan: false,
      top: 25,
      skip: 0,
      data: null,
      selected: new Map(),
      rowByKey: new Map(),
      exporting: false,
    };
  }

  function freshSpreadsheetState() {
    return {
      loading: false,
      error: null,
      table: null,
      search: '',
      scan: false,
      scanColumn: 'all',
      top: 25,
      skip: 0,
      selected: new Map(),
      rowByKey: new Map(),
      exporting: false,
    };
  }

  const dom = {
    html: document.documentElement,
    themeColor: $('theme-color-meta'),
    connectionIndicator: $('connection-indicator'),
    sidebar: $('sidebar'),
    sidebarBackdrop: $('sidebar-backdrop'),
    sidebarClose: $('sidebar-close'),
    menuToggle: $('menu-toggle'),
    dashboardNav: $('dashboard-nav'),
    intelligenceNav: $('intelligence-nav'),
    spreadsheetNav: $('spreadsheet-nav'),
    chatNav: $('chat-nav'),
    conversationSection: $('conversation-section'),
    newChat: $('new-chat'),
    conversations: $('conversation-list'),
    refreshConversations: $('refresh-conversations'),
    metadataPill: $('metadata-pill'),
    metadataText: $('metadata-text'),
    refreshMetadata: $('refresh-metadata'),
    accountCard: $('account-card'),
    accountAvatar: $('account-avatar'),
    accountName: $('account-name'),
    accountRole: $('account-role'),
    logoutBtn: $('logout-btn'),
    viewTitle: $('view-title'),
    viewSubtitle: $('view-subtitle'),
    topbarUser: $('topbar-user'),
    langToggle: $('lang-toggle'),
    themeToggle: $('theme-toggle'),
    dashboardView: $('dashboard-view'),
    intelligenceView: $('intelligence-view'),
    moduleView: $('module-view'),
    spreadsheetView: $('spreadsheet-view'),
    dashboardScroll: $('dashboard-scroll'),
    dashboardUpdated: $('dashboard-updated'),
    refreshDashboard: $('refresh-dashboard'),
    dataSourceToggle: $('data-source-toggle'),
    dataSourceStatus: $('data-source-status'),
    dashboardScan: $('dashboard-scan'),
    dashboardConnectPhone: $('dashboard-connect-phone'),
    dashboardGoChat: $('dashboard-go-chat'),
    leakageStatus: $('leakage-status'),
    leakageFilters: $('leakage-filters'),
    leakageDateFrom: $('leakage-date-from'),
    leakageDateTo: $('leakage-date-to'),
    leakageCompareFrom: $('leakage-compare-from'),
    leakageCompareTo: $('leakage-compare-to'),
    leakageCompany: $('leakage-company'),
    leakageApply: $('leakage-apply'),
    leakageReset: $('leakage-reset'),
    leakageKpiGrid: $('leakage-kpi-grid'),
    leakageSections: $('leakage-sections'),
    erpStatus: $('erp-status'),
    erpStatusDot: $('erp-status-dot'),
    aiStatus: $('ai-status'),
    aiStatusDot: $('ai-status-dot'),
    modelSelect: $('model-select'),
    catalogStatus: $('catalog-status'),
    catalogStatusDot: $('catalog-status-dot'),
    kpiGrid: $('kpi-grid'),
    decisionGrid: $('decision-grid'),
    analysisGrid: $('analysis-grid'),
    analysisStatus: $('analysis-status'),
    modulesStatus: $('modules-status'),
    moduleGrid: $('module-grid'),
    moduleBrowser: $('module-browser'),
    moduleBrowserClose: $('module-browser-close'),
    moduleBrowserCategory: $('module-browser-category'),
    moduleBrowserTitle: $('module-browser-title'),
    moduleBrowserDescription: $('module-browser-description'),
    moduleBrowserCount: $('module-browser-count'),
    moduleSearch: $('module-search'),
    moduleSearchInput: $('module-search-input'),
    moduleSearchClear: $('module-search-clear'),
    moduleTableWrap: $('module-table-wrap'),
    modulePager: $('module-pager'),
    modulePageInfo: $('module-page-info'),
    modulePageSize: $('module-page-size'),
    modulePageControls: $('module-page-controls'),
    moduleSelectionBar: $('module-selection-bar'),
    moduleSelectionCount: $('module-selection-count'),
    moduleExport: $('module-export'),
    moduleSelectionClear: $('module-selection-clear'),
    spreadsheetFileInput: $('spreadsheet-file-input'),
    spreadsheetUploadBtn: $('spreadsheet-upload-btn'),
    spreadsheetReplaceBtn: $('spreadsheet-replace-btn'),
    spreadsheetUploadStatus: $('spreadsheet-upload-status'),
    spreadsheetFileName: $('spreadsheet-file-name'),
    spreadsheetControls: $('spreadsheet-controls'),
    spreadsheetSearch: $('spreadsheet-search'),
    spreadsheetSearchInput: $('spreadsheet-search-input'),
    spreadsheetScanClear: $('spreadsheet-scan-clear'),
    spreadsheetScanColumn: $('spreadsheet-scan-column'),
    spreadsheetScan: $('spreadsheet-scan'),
    spreadsheetConnectPhone: $('spreadsheet-connect-phone'),
    spreadsheetTableWrap: $('spreadsheet-table-wrap'),
    spreadsheetSelectionBar: $('spreadsheet-selection-bar'),
    spreadsheetSelectionCount: $('spreadsheet-selection-count'),
    spreadsheetExport: $('spreadsheet-export'),
    spreadsheetSelectionClear: $('spreadsheet-selection-clear'),
    spreadsheetPager: $('spreadsheet-pager'),
    spreadsheetPageInfo: $('spreadsheet-page-info'),
    spreadsheetPageSize: $('spreadsheet-page-size'),
    spreadsheetPageControls: $('spreadsheet-page-controls'),
    chatView: $('chat-view'),
    messages: $('messages'),
    empty: $('empty-state'),
    suggestions: $('suggestions'),
    statusPanel: $('status-panel'),
    statusLabel: $('status-label'),
    statusDetail: $('status-detail'),
    statusSteps: $('status-steps'),
    composer: $('composer'),
    input: $('message-input'),
    imageInput: $('image-input'),
    attach: $('attach-btn'),
    imagePreviews: $('image-previews'),
    send: $('send-btn'),
    stop: $('stop-btn'),
    charCount: $('char-count'),
    modalBackdrop: $('modal-backdrop'),
    modalTitle: $('modal-title'),
    modalBody: $('modal-body'),
    modalField: $('modal-field'),
    modalInputLabel: $('modal-input-label'),
    modalInput: $('modal-input'),
    modalError: $('modal-error'),
    modalCancel: $('modal-cancel'),
    modalConfirm: $('modal-confirm'),
    toast: $('toast'),
    moduleConnectPhone: $('module-connect-phone'),
    scanOpen: $('scan-open'),
    scannerDialog: $('scanner-dialog'),
    scanModel: $('scan-model'),
    scanVideo: $('scanner-video'),
    scanStatus: $('scanner-status'),
    scanStart: $('scan-start'),
    scanClose: $('scan-close'),
    deviceDialog: $('device-connection-dialog'),
    deviceDialogClose: $('device-dialog-close'),
    deviceModel: $('device-model'),
    deviceInstructions: $('device-instructions'),
    deviceQr: $('pairing-qr'),
    devicePairingPanel: $('pairing-panel'),
    deviceManualLink: $('device-manual-link'),
    devicePairingUrl: $('device-pairing-url'),
    deviceStatus: $('device-session-status'),
    deviceCountdown: $('device-countdown'),
    deviceLabel: $('device-label'),
    deviceLatest: $('device-latest'),
    deviceResult: $('device-result-value'),
    deviceCancel: $('device-cancel'),
    deviceStart: $('device-start-session'),
  };

  class ApiError extends Error {
    constructor(message, status, code, retryAfterSeconds) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
      this.code = code;
      this.retryAfterSeconds = retryAfterSeconds;
    }
  }

  function t(key, vars) {
    const dict = I18N[state.lang] || I18N.en;
    let value = dict[key] ?? I18N.en[key] ?? key;
    if (vars) {
      for (const [name, replacement] of Object.entries(vars)) {
        value = value.replace(new RegExp(`\\{${name}\\}`, 'g'), String(replacement));
      }
    }
    return value;
  }

  function friendlyApiError(error) {
    const code = String((error && error.code) || '');
    const key =
      code === 'ERP_EVIDENCE_UNAVAILABLE'
        ? 'error_evidence'
        : code === 'D365_AUTH_ERROR' || code === 'AI_AUTH_ERROR' || code === 'FORBIDDEN'
          ? 'error_auth'
          : code === 'AI_UNAVAILABLE' || code === 'NETWORK'
            ? 'error_connectivity'
            : code === 'AI_MODEL_ERROR' || code === 'AI_INVALID_RESPONSE' || code === 'AI_CONTEXT_LENGTH'
              ? 'error_ai_model'
              : code === 'D365_UPSTREAM_ERROR' || code === 'METADATA_UNAVAILABLE'
                ? 'error_erp'
                : code === 'TOOL_ERROR' || code === 'ERP_EVIDENCE_UNAVAILABLE'
                  ? 'error_retrieval'
                  : '';
    if (key) return t(key);
    return (error && error.message) || (code ? t('error_code', { code }) : t('failed_answer'));
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => {
      switch (character) {
        case '&':
          return '&amp;';
        case '<':
          return '&lt;';
        case '>':
          return '&gt;';
        case '"':
          return '&quot;';
        default:
          return '&#39;';
      }
    });
  }

  function inlineMarkdown(raw) {
    let text = escapeHtml(raw);
    const codes = [];
    text = text.replace(/`([^`]+)`/g, (_match, code) => {
      const index = codes.length;
      codes.push(`<code>${code}</code>`);
      return `\u0001C${index}\u0001`;
    });
    text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    text = text.replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/gi,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>',
    );
    text = text.replace(/\u0001C(\d+)\u0001/g, (_match, index) => codes[Number(index)] || '');
    return text;
  }

  function splitTableRow(line) {
    let value = line.trim();
    if (value.startsWith('|')) value = value.slice(1);
    if (value.endsWith('|')) value = value.slice(0, -1);
    return value.split('|').map((cell) => cell.trim());
  }

  function isTableSeparator(line) {
    if (!line.includes('|')) return false;
    const cells = splitTableRow(line);
    return cells.length >= 2 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
  }

  function startsBlock(lines, index) {
    const line = lines[index];
    if (!line) return true;
    if (/^\u0000B\d+\u0000$/.test(line.trim())) return true;
    if (/^#{1,6}\s+/.test(line)) return true;
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) return true;
    if (/^>\s?/.test(line)) return true;
    if (/^\s*[-*+]\s+/.test(line) || /^\s*\d+[.)]\s+/.test(line)) return true;
    if (line.includes('|') && index + 1 < lines.length && isTableSeparator(lines[index + 1])) return true;
    return false;
  }

  function renderMarkdown(source) {
    const blocks = [];
    let text = String(source || '').replace(/\r\n?/g, '\n');
    text = text.replace(/```([^\n`]*)\n?([\s\S]*?)```/g, (_match, language, code) => {
      const safeLanguage = /^[a-z0-9+#.-]{0,20}$/i.test(String(language).trim())
        ? String(language).trim()
        : '';
      const index = blocks.length;
      const languageAttr = safeLanguage ? ` data-lang="${safeLanguage}"` : '';
      blocks.push(`<pre class="code-block"${languageAttr}><code>${escapeHtml(code.replace(/\n$/, ''))}</code></pre>`);
      return `\u0000B${index}\u0000`;
    });

    const lines = text.split('\n');
    const out = [];
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (!line.trim()) {
        i += 1;
        continue;
      }

      const blockMatch = /^\u0000B(\d+)\u0000$/.exec(line.trim());
      if (blockMatch) {
        out.push(blocks[Number(blockMatch[1])] || '');
        i += 1;
        continue;
      }

      const heading = /^(#{1,6})\s+(.+)$/.exec(line);
      if (heading) {
        const level = heading[1].length;
        out.push(`<h${level}>${inlineMarkdown(heading[2])}</h${level}>`);
        i += 1;
        continue;
      }

      if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
        out.push('<hr>');
        i += 1;
        continue;
      }

      if (/^>\s?/.test(line)) {
        const quote = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) {
          quote.push(lines[i].replace(/^>\s?/, ''));
          i += 1;
        }
        out.push(`<blockquote>${inlineMarkdown(quote.join(' '))}</blockquote>`);
        continue;
      }

      const unordered = /^\s*[-*+]\s+/.test(line);
      const ordered = /^\s*\d+[.)]\s+/.test(line);
      if (unordered || ordered) {
        const items = [];
        const pattern = ordered ? /^\s*\d+[.)]\s+(.*)$/ : /^\s*[-*+]\s+(.*)$/;
        while (i < lines.length && pattern.test(lines[i])) {
          const match = pattern.exec(lines[i]);
          items.push(`<li>${inlineMarkdown(match ? match[1] : '')}</li>`);
          i += 1;
        }
        out.push(`<${ordered ? 'ol' : 'ul'}>${items.join('')}</${ordered ? 'ol' : 'ul'}>`);
        continue;
      }

      if (line.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
        const header = splitTableRow(line);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
          if (isTableSeparator(lines[i])) {
            i += 1;
            continue;
          }
          rows.push(splitTableRow(lines[i]));
          i += 1;
        }
        const headHtml = header.map((cell) => `<th>${inlineMarkdown(cell)}</th>`).join('');
        const bodyHtml = rows
          .map(
            (row) =>
              `<tr>${header
                .map((_cell, index) => `<td>${inlineMarkdown(row[index] ?? '')}</td>`)
                .join('')}</tr>`,
          )
          .join('');
        out.push(
          `<div class="md-table-wrap"><table class="md-table"><thead><tr>${headHtml}</tr></thead><tbody>${bodyHtml}</tbody></table></div>`,
        );
        continue;
      }

      const paragraph = [line];
      i += 1;
      while (i < lines.length && lines[i].trim() && !startsBlock(lines, i)) {
        paragraph.push(lines[i]);
        i += 1;
      }
      out.push(`<p>${inlineMarkdown(paragraph.join(' '))}</p>`);
    }
    return out.join('');
  }

  function icon(name, size) {
    const wrapper = document.createElement('span');
    wrapper.innerHTML = ICONS[name] || '';
    const svg = wrapper.firstElementChild;
    if (svg instanceof SVGElement) {
      svg.setAttribute('width', String(size || 15));
      svg.setAttribute('height', String(size || 15));
      svg.setAttribute('aria-hidden', 'true');
      return svg;
    }
    return document.createTextNode('');
  }

  function applyTheme() {
    dom.html.dataset.theme = state.theme;
    dom.themeColor.setAttribute('content', state.theme === 'dark' ? '#151d19' : '#f5f7f4');
    dom.themeToggle.setAttribute(
      'aria-label',
      state.theme === 'dark' ? (state.lang === 'ar' ? 'الوضع الفاتح' : 'Switch to light theme') : state.lang === 'ar' ? 'الوضع الداكن' : 'Switch to dark theme',
    );
  }

  function applyLanguage() {
    dom.html.lang = state.lang;
    dom.html.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-i18n]').forEach((element) => {
      const key = element.getAttribute('data-i18n');
      if (key) element.textContent = t(key);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((element) => {
      const key = element.getAttribute('data-i18n-placeholder');
      if (key) element.setAttribute('placeholder', t(key));
    });
    document.querySelectorAll('[data-i18n-aria]').forEach((element) => {
      const key = element.getAttribute('data-i18n-aria');
      if (key) element.setAttribute('aria-label', t(key));
    });
    dom.langToggle.textContent = state.lang === 'ar' ? 'English' : 'العربية';
    dom.langToggle.setAttribute('aria-label', state.lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية');
    dom.modalCancel.textContent = t('cancel');
    dom.modalConfirm.textContent = t('confirm');
    renderSuggestions();
    applyTheme();
    updateViewChrome();
    updateMetaPill(state.health ? state.health.metadata : null);
    renderAccount();
    renderDashboard();
    renderSpreadsheet();
    if (window.TouchIntelligence && typeof window.TouchIntelligence.onLanguage === 'function') {
      window.TouchIntelligence.onLanguage(state.lang);
    }
    if (state.current && !state.sending && state.view === 'chat') renderConversation(state.current);
  }

  function updateViewChrome() {
    const moduleTitle = state.view === 'module'
      ? localizedText(moduleDefinition(state.activeModule)?.title) || state.activeModule || t('modules_title')
      : '';
    const viewTitle =
      state.view === 'dashboard'
        ? t('view_dashboard_title')
        : state.view === 'module'
          ? moduleTitle
          : state.view === 'spreadsheet'
            ? t('view_spreadsheet_title')
            : state.view === 'intelligence'
              ? t('view_intelligence_title')
              : t('view_chat_title');
    document.title = `${t('brand')} · ${viewTitle}`;
    if (state.view === 'dashboard') {
      dom.viewTitle.textContent = t('view_dashboard_title');
      dom.viewSubtitle.textContent = t('view_dashboard_subtitle');
      return;
    }
    if (state.view === 'module') {
      dom.viewTitle.textContent = moduleTitle;
      dom.viewSubtitle.textContent = localizedText(moduleDefinition(state.activeModule)?.description) || '';
      return;
    }
    if (state.view === 'spreadsheet') {
      dom.viewTitle.textContent = t('view_spreadsheet_title');
      dom.viewSubtitle.textContent = t('view_spreadsheet_subtitle');
      return;
    }
    if (state.view === 'intelligence') {
      dom.viewTitle.textContent = t('view_intelligence_title');
      dom.viewSubtitle.textContent = t('view_intelligence_subtitle');
      return;
    }
    dom.viewTitle.textContent = state.current ? state.current.title : t('view_chat_title');
    dom.viewSubtitle.textContent = state.current
      ? t('subtitle_messages', {
          n: state.current.messages.length,
          when: formatRelative(state.current.updatedAt),
        })
      : t('view_chat_subtitle');
  }

  function updateTitle() {
    if (state.view === 'chat') updateViewChrome();
  }

  function setEmptyVisible(visible) {
    dom.empty.hidden = !visible;
    dom.messages.hidden = visible;
  }

  // --- Session and account -------------------------------------------------

  function redirectToLogin() {
    if (state.redirecting) return;
    state.redirecting = true;
    const next = `${window.location.pathname}${window.location.search}`;
    const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/';
    window.location.replace(`/login?next=${encodeURIComponent(safeNext)}`);
  }

  function initials(value) {
    const parts = String(value || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
    return `${parts[0].slice(0, 1)}${parts[parts.length - 1].slice(0, 1)}`.toUpperCase();
  }

  function renderAccount() {
    if (!state.user) {
      dom.accountCard.hidden = true;
      dom.topbarUser.hidden = true;
      return;
    }
    const name = state.user.displayName || state.user.username || '';
    dom.accountName.textContent = name;
    dom.accountRole.textContent = state.user.role || '';
    dom.accountAvatar.textContent = initials(name);
    dom.accountCard.hidden = false;
    dom.topbarUser.hidden = false;
    dom.topbarUser.textContent = t('signed_in_as', { name });
    dom.logoutBtn.title = t('sign_out');
    dom.accountCard.title = state.user.role ? `${name} · ${state.user.role}` : name;
  }

  async function logout() {
    dom.logoutBtn.disabled = true;
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch {
      // The redirect still applies when the server cannot be reached.
    }
    state.user = null;
    window.location.replace('/login');
  }

  async function loadSession() {
    try {
      const session = await api('/api/auth/me');
      if (!session || !session.authenticated || !session.user) {
        redirectToLogin();
        return false;
      }
      state.user = session.user;
      renderAccount();
      return true;
    } catch (error) {
      if (error && error.status === 401) redirectToLogin();
      else toast(error && error.message ? error.message : t('network_error'), true);
      return false;
    }
  }

  // --- View switching ------------------------------------------------------

  function setView(view, options) {
    const next = ['chat', 'module', 'spreadsheet', 'intelligence'].includes(view) ? view : 'dashboard';
    const settings = options || {};
    if (next !== 'module' && state.activeModule) {
      cancelModuleSearchTimer();
      state.activeModule = null;
      state.records = freshRecordsState();
      dom.moduleBrowser.hidden = true;
      dom.moduleSearchInput.value = '';
      if (window.location.pathname.startsWith('/modules/')) window.history.replaceState({}, '', '/');
    }
    if (next !== 'spreadsheet' && window.location.pathname === '/spreadsheet') {
      window.history.replaceState({}, '', '/');
    }
    state.view = next;
    dom.dashboardView.hidden = next !== 'dashboard';
    dom.intelligenceView.hidden = next !== 'intelligence';
    dom.moduleView.hidden = next !== 'module';
    dom.spreadsheetView.hidden = next !== 'spreadsheet';
    dom.chatView.hidden = next !== 'chat';
    dom.conversationSection.hidden = next !== 'chat';
    dom.dashboardNav.classList.toggle('active', next === 'dashboard');
    dom.intelligenceNav.classList.toggle('active', next === 'intelligence');
    dom.spreadsheetNav.classList.toggle('active', next === 'spreadsheet');
    dom.chatNav.classList.toggle('active', next === 'chat');
    if (next === 'dashboard') dom.dashboardNav.setAttribute('aria-current', 'page');
    else dom.dashboardNav.removeAttribute('aria-current');
    if (next === 'intelligence') dom.intelligenceNav.setAttribute('aria-current', 'page');
    else dom.intelligenceNav.removeAttribute('aria-current');
    if (next === 'spreadsheet') dom.spreadsheetNav.setAttribute('aria-current', 'page');
    else dom.spreadsheetNav.removeAttribute('aria-current');
    if (next === 'chat') dom.chatNav.setAttribute('aria-current', 'page');
    else dom.chatNav.removeAttribute('aria-current');
    updateViewChrome();
    if (!settings.silent) closeSidebar();
    if (next === 'dashboard') {
      if (!settings.skipLoad) void ensureDashboard();
    } else if (next === 'chat') {
      if (!state.conversationsLoaded) void bootstrapConversations();
      if (!settings.skipFocus) {
        window.requestAnimationFrame(() => dom.input.focus());
      }
    } else if (next === 'spreadsheet') {
      renderSpreadsheet();
    }
    if (window.TouchIntelligence && typeof window.TouchIntelligence.onView === 'function') {
      window.TouchIntelligence.onView(next);
    }
  }

  function openSpreadsheet() {
    if (window.location.pathname !== '/spreadsheet') {
      window.history.pushState({ view: 'spreadsheet' }, '', '/spreadsheet');
    }
    setView('spreadsheet');
  }

  // --- Dashboard -----------------------------------------------------------

  function localizedText(value) {
    if (!value || typeof value !== 'object') return '';
    return state.lang === 'ar' ? value.ar || value.en || '' : value.en || value.ar || '';
  }

  function humanizeField(value) {
    const text = String(value || '');
    const spaced = text.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ');
    return spaced.charAt(0).toUpperCase() + spaced.slice(1);
  }

  function categoryKey(category) {
    return `category_${category || 'organization'}`;
  }

  function formatCount(value) {
    return typeof value === 'number' && Number.isFinite(value) ? numberFormat(value) : '—';
  }

  function moduleSummary(id) {
    const overview = state.dashboard.overview;
    if (overview && Array.isArray(overview.modules)) {
      const found = overview.modules.find((module) => module.id === id);
      if (found) return found;
    }
    return null;
  }

  function moduleDefinition(id) {
    const catalog = state.dashboard.modules;
    if (catalog && Array.isArray(catalog.modules)) {
      return catalog.modules.find((module) => module.id === id) || null;
    }
    return null;
  }

  function updateDashboardChrome() {
    const dashboard = state.dashboard;
    dom.refreshDashboard.disabled = dashboard.loading;
    dom.refreshDashboard.setAttribute('aria-busy', dashboard.loading ? 'true' : 'false');
    const refreshLabel = dom.refreshDashboard.querySelector('[data-i18n="refresh"]');
    if (refreshLabel) refreshLabel.textContent = t(dashboard.loading ? 'refreshing' : 'refresh');

    if (dashboard.refreshedAt) {
      dom.dashboardUpdated.textContent = t('dashboard_updated', {
        when: formatDateTime(dashboard.refreshedAt),
      });
    } else {
      dom.dashboardUpdated.textContent = dashboard.loading ? t('dashboard_loading') : '';
    }

    const overview = dashboard.overview;
    if (overview) {
      dom.modulesStatus.textContent = t('modules_available', {
        available: numberFormat(overview.availableModules ?? 0),
        total: numberFormat(overview.totalModules ?? 0),
      });
    } else {
      dom.modulesStatus.textContent = dashboard.loading ? t('dashboard_loading') : '';
    }

    const analysis = dashboard.analysis;
    if (analysis && Array.isArray(analysis.breakdowns)) {
      const live = analysis.breakdowns.filter((item) => item.status === 'ok').length;
      dom.analysisStatus.textContent = `${numberFormat(live)} / ${numberFormat(analysis.breakdowns.length)}`;
    } else {
      dom.analysisStatus.textContent = '';
    }
  }

  function renderDashboard() {
    updateDashboardChrome();
    renderKpis();
    renderDecision();
    renderAnalysis();
    renderFinancialLeakage();
    renderModules();
    if (state.activeModule) renderModuleBrowser();
  }

  function dashboardNote(message, isError) {
    const note = document.createElement('p');
    note.className = `dashboard-empty${isError ? ' error' : ''}`;
    note.textContent = message;
    return note;
  }

  function formatMoneyValue(mv) {
    if (!mv || mv.amount === null || mv.amount === undefined) return t('kpi_unavailable');
    const amount = Number(mv.amount);
    const formatted = Number.isFinite(amount) ? amount.toLocaleString(state.lang === 'ar' ? 'ar-EG' : 'en-US', { maximumFractionDigits: 2 }) : String(mv.amount);
    const currency = mv.currency ? ` ${mv.currency}` : '';
    const suffix = mv.state === 'estimated' ? ` (${t('leakage_estimated')})` : '';
    return `${formatted}${currency}${suffix}`;
  }

  function leakageSeverityClass(severity) {
    const s = String(severity || '').toLowerCase();
    if (s === 'critical') return 'severity-critical';
    if (s === 'high') return 'severity-high';
    if (s === 'medium') return 'severity-medium';
    return 'severity-low';
  }

  function renderFinancialLeakage() {
    if (!dom.leakageKpiGrid || !dom.leakageSections) return;
    const data = state.dashboard.financialLeakage;
    const err = state.dashboard.financialLeakageError;
    dom.leakageKpiGrid.replaceChildren();
    dom.leakageSections.replaceChildren();
    if (dom.leakageStatus) dom.leakageStatus.textContent = data ? t('dashboard_updated', { when: formatTimestamp(data.generatedAt) }) : '';

    if (!data) {
      dom.leakageKpiGrid.append(dashboardNote(err || t('dashboard_loading'), Boolean(err)));
      return;
    }

    const k = data.kpis || {};
    const cards = [
      { label: t('leakage_kpi_exposure'), value: formatMoneyValue(k.totalIdentifiedExposure), meta: t('leakage_kpi_exposure_meta') },
      { label: t('leakage_kpi_issues'), value: numberFormat(k.issueCount ?? 0), meta: t('leakage_kpi_issues_meta') },
      { label: t('leakage_kpi_high_risk'), value: numberFormat(k.highRiskIssueCount ?? 0), meta: t('leakage_kpi_high_risk_meta') },
      { label: t('leakage_kpi_margin'), value: numberFormat(k.decliningMarginProducts ?? 0), meta: t('leakage_kpi_margin_meta') },
      { label: t('leakage_kpi_purchase'), value: numberFormat(k.unusualPurchaseCostIncreases ?? 0), meta: t('leakage_kpi_purchase_meta') },
      { label: t('leakage_kpi_customers'), value: numberFormat(k.lowProfitCustomers ?? 0), meta: t('leakage_kpi_customers_meta') },
      { label: t('leakage_kpi_production'), value: numberFormat(k.productionCostOverruns ?? 0), meta: t('leakage_kpi_production_meta') },
      { label: t('leakage_kpi_inventory'), value: numberFormat(k.inefficientInventoryItems ?? 0), meta: t('leakage_kpi_inventory_meta') },
    ];
    for (const c of cards) {
      const card = document.createElement('article');
      card.className = 'kpi-card';
      const label = document.createElement('span'); label.className = 'kpi-label'; label.textContent = c.label;
      const value = document.createElement('strong'); value.className = 'kpi-value'; value.textContent = c.value;
      const meta = document.createElement('span'); meta.className = 'kpi-meta'; meta.textContent = c.meta;
      card.append(label, value, meta);
      dom.leakageKpiGrid.append(card);
    }

    const sections = data.sections ? Object.values(data.sections) : [];
    for (const section of sections) {
      const card = document.createElement('article');
      card.className = 'analysis-card leakage-card';
      const head = document.createElement('div'); head.className = 'analysis-card-head';
      const h = document.createElement('h3'); h.textContent = section.title || section.id;
      const badge = document.createElement('span'); badge.className = `status-badge status-${section.status || 'ok'}`; badge.textContent = section.status || 'ok';
      head.append(h, badge);
      card.append(head);

      const summary = document.createElement('p');
      summary.className = 'analysis-foot';
      summary.textContent = `${t('leakage_issues')}: ${numberFormat(section.summary?.issueCount ?? 0)} · ${t('leakage_high_risk')}: ${numberFormat(section.summary?.highRiskCount ?? 0)} · ${t('leakage_exposure')}: ${formatMoneyValue(section.summary?.totalExposure)}`;
      card.append(summary);

      if (Array.isArray(section.limitations) && section.limitations.length) {
        const lim = document.createElement('p'); lim.className = 'leakage-limitations';
        lim.textContent = section.limitations.join(' ');
        card.append(lim);
      }

      const issues = Array.isArray(section.issues) ? section.issues.slice(0, 10) : [];
      if (issues.length) {
        const wrap = document.createElement('div'); wrap.className = 'data-table-wrap';
        const table = document.createElement('table'); table.className = 'data-table';
        const thead = document.createElement('thead'); const hr = document.createElement('tr');
        [t('leakage_col_affected'), t('leakage_col_current'), t('leakage_col_prev'), t('leakage_col_impact'), t('leakage_col_variance'), t('leakage_col_severity')].forEach((txt) => { const th = document.createElement('th'); th.textContent = txt; hr.append(th); });
        thead.append(hr); table.append(thead);
        const tbody = document.createElement('tbody');
        for (const issue of issues) {
          const tr = document.createElement('tr');
          const affected = `${issue.affected?.id ?? ''}${issue.affected?.name ? ` — ${issue.affected.name}` : ''}`;
          const vals = [affected, issue.currentValue ?? '—', issue.previousOrBenchmarkValue ?? '—', formatMoneyValue(issue.financialImpact), issue.percentageVariance === null || issue.percentageVariance === undefined ? '—' : `${issue.percentageVariance}%`, issue.severity ?? '—'];
          vals.forEach((v, idx) => {
            const td = document.createElement('td');
            if (idx === 5) { const span = document.createElement('span'); span.className = `severity-badge ${leakageSeverityClass(issue.severity)}`; span.textContent = String(v); td.append(span); }
            else td.textContent = String(v ?? '—');
            tr.append(td);
          });
          tr.title = issue.explanation || '';
          tr.addEventListener('click', () => openLeakageIssue(issue));
          tbody.append(tr);
        }
        table.append(tbody); wrap.append(table); card.append(wrap);
      } else {
        card.append(dashboardNote(section.available ? t('leakage_no_issues') : t('leakage_unavailable'), false));
      }

      dom.leakageSections.append(card);
    }
  }

  function openLeakageIssue(issue) {
    const body = document.createElement('div');
    const lines = [
      [t('leakage_col_category'), issue.category],
      [t('leakage_col_affected'), `${issue.affected?.type || ''}: ${issue.affected?.id || ''}${issue.affected?.name ? ` (${issue.affected.name})` : ''}`],
      [t('leakage_col_current'), issue.currentValue],
      [t('leakage_col_prev'), issue.previousOrBenchmarkValue],
      [t('leakage_col_impact'), formatMoneyValue(issue.financialImpact)],
      [t('leakage_col_variance'), issue.percentageVariance],
      [t('leakage_col_severity'), issue.severity],
      [t('leakage_detected_at'), issue.detectedAt],
    ];
    for (const [k,v] of lines) {
      const p = document.createElement('p'); p.className = 'leakage-detail-line';
      const strong = document.createElement('strong'); strong.textContent = `${k}: `;
      p.append(strong, document.createTextNode(String(v ?? '—')));
      body.append(p);
    }
    if (issue.explanation) { const p = document.createElement('p'); p.textContent = issue.explanation; body.append(p); }
    if (Array.isArray(issue.sourceRecords) && issue.sourceRecords.length) {
      const h = document.createElement('h4'); h.textContent = t('leakage_source_records'); body.append(h);
      const pre = document.createElement('pre'); pre.className = 'leakage-source-pre';
      pre.textContent = JSON.stringify(issue.sourceRecords, null, 2);
      body.append(pre);
    }
    openModal({ title: issue.title || t('leakage_issue'), body, confirmText: t('modal_close'), cancelText: null });
  }

  function renderKpis() {
    dom.kpiGrid.replaceChildren();
    const overview = state.dashboard.overview;
    if (!overview || !Array.isArray(overview.modules) || overview.modules.length === 0) {
      const message = state.dashboard.loading
        ? t('dashboard_loading')
        : state.dashboard.error || t('kpi_empty');
      dom.kpiGrid.append(dashboardNote(message, Boolean(state.dashboard.error)));
      return;
    }

    let featured = overview.modules.filter((module) => module.featured);
    if (featured.length === 0) featured = overview.modules.slice(0, 6);

    for (const module of featured) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `kpi-card${module.status === 'ok' ? '' : ' unavailable'}`;
      card.addEventListener('click', () => openModule(module.id));
      card.addEventListener('pointerdown', () => { void preloadModuleRecords(module.id); });
      card.addEventListener('pointerenter', () => { void preloadModuleRecords(module.id); });
      card.addEventListener('focus', () => { void preloadModuleRecords(module.id); });
      if (module.status !== 'ok' && module.error) card.title = module.error;

      const label = document.createElement('span');
      label.className = 'kpi-label';
      label.textContent = localizedText(module.title);

      const value = document.createElement('strong');
      value.className = 'kpi-value';
      value.textContent = module.status === 'ok' ? formatCount(module.count) : '—';

      const meta = document.createElement('span');
      meta.className = 'kpi-meta';
      meta.textContent =
        module.status === 'ok'
          ? `${t(categoryKey(module.category))} · ${module.entitySet}`
          : `${t('kpi_unavailable')} · ${module.entitySet}`;

      card.append(label, value, meta);
      dom.kpiGrid.append(card);
    }
  }

  function renderAnalysis() {
    dom.analysisGrid.replaceChildren();
    const analysis = state.dashboard.analysis;
    if (!analysis || !Array.isArray(analysis.breakdowns) || analysis.breakdowns.length === 0) {
      const message = state.dashboard.loading
        ? t('dashboard_loading')
        : state.dashboard.error || t('analysis_unavailable');
      dom.analysisGrid.append(dashboardNote(message, Boolean(state.dashboard.error)));
      return;
    }
    // Decision-section cards render into #decision-grid instead.
    for (const breakdown of analysis.breakdowns) {
      if (breakdown.section === 'decision') continue;
      dom.analysisGrid.append(renderBreakdownCard(breakdown));
    }
  }

  const CHART_COLORS = ['#ff5659', '#a8c26e', '#2a9d8f', '#e9c46a', '#5b8e7d', '#4ea8de', '#9d7ea8'];
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function groupShare(groups, group) {
    if (typeof group.share === 'number' && Number.isFinite(group.share)) return group.share;
    const total = groups.reduce((sum, item) => sum + (Number(item.count) || 0), 0);
    return total > 0 ? (Number(group.count) || 0) / total : 0;
  }

  function displayGroupKey(key) {
    const text = key === null || key === undefined ? '' : String(key).trim();
    return text === '' || text === '(blank)' ? '—' : text;
  }

  function formatShare(share) {
    const pct = Math.round((Number(share) || 0) * 1000) / 10;
    return Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(1)}%`;
  }

  // --- Interactive chart layer --------------------------------------------
  // One shared floating tooltip used by every chart element.
  const chartTooltip = document.createElement('div');
  chartTooltip.className = 'chart-tooltip';
  chartTooltip.setAttribute('role', 'tooltip');
  chartTooltip.hidden = true;
  document.body.append(chartTooltip);

  function formatValue(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return String(value ?? '');
    return new Intl.NumberFormat(state.lang === 'ar' ? 'ar' : 'en', {
      maximumFractionDigits: 2,
    }).format(number);
  }

  function tooltipHtml(groups, group) {
    const valueTotal = groups.reduce(
      (sum, item) =>
        sum + (typeof item.value === 'number' && Number.isFinite(item.value) ? item.value : 0),
      0,
    );
    const parts = [
      `<strong>${escapeHtml(displayGroupKey(group.key))}</strong>`,
      `${escapeHtml(formatCount(group.count))} · ${escapeHtml(formatShare(groupShare(groups, group)))}`,
    ];
    if (valueTotal > 0 && typeof group.value === 'number' && Number.isFinite(group.value)) {
      parts.push(escapeHtml(formatValue(group.value)));
    }
    return parts.join('<br>');
  }

  function showChartTooltip(event, html) {
    chartTooltip.innerHTML = html;
    chartTooltip.hidden = false;
    moveChartTooltip(event);
  }

  function moveChartTooltip(event) {
    if (chartTooltip.hidden) return;
    const pad = 14;
    const rect = chartTooltip.getBoundingClientRect();
    let left = event.clientX + pad;
    let top = event.clientY + pad;
    if (left + rect.width > window.innerWidth - 8) left = event.clientX - rect.width - pad;
    if (top + rect.height > window.innerHeight - 8) top = event.clientY - rect.height - pad;
    chartTooltip.style.left = `${Math.max(8, left)}px`;
    chartTooltip.style.top = `${Math.max(8, top)}px`;
  }

  function hideChartTooltip() {
    chartTooltip.hidden = true;
  }

  function sortGroups(groups, mode) {
    const copy = groups.slice();
    if (mode === 'name') {
      copy.sort((a, b) => displayGroupKey(a.key).localeCompare(displayGroupKey(b.key)));
    } else if (mode === 'value') {
      copy.sort((a, b) => (Number(b.value) || 0) - (Number(a.value) || 0));
    } else {
      copy.sort((a, b) => (Number(b.count) || 0) - (Number(a.count) || 0));
    }
    return copy;
  }

  /**
   * Wires hover tooltip, selection, drill-down and keyboard access onto one
   * chart element. Click behaviour comes from opts.onSelect (drill or toggle).
   */
  function bindGroupElement(element, groups, group, opts) {
    const options = opts || {};
    element.classList.toggle('selected', options.selectedKey === group.key);
    element.addEventListener('pointerenter', (event) => {
      showChartTooltip(event, tooltipHtml(groups, group));
      if (options.onHover) options.onHover(group, true);
    });
    element.addEventListener('pointermove', moveChartTooltip);
    element.addEventListener('pointerleave', () => {
      hideChartTooltip();
      if (options.onHover) options.onHover(group, false);
    });
    element.addEventListener('blur', hideChartTooltip);
    if (!options.onSelect) return;
    element.addEventListener('click', () => options.onSelect(group));
    element.tabIndex = 0;
    element.setAttribute('role', 'button');
    element.setAttribute('aria-label', `${displayGroupKey(group.key)}: ${formatCount(group.count)}`);
    element.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        options.onSelect(group);
      }
    });
  }

  function buildBarChart(groups, opts) {
    const list = document.createElement('ul');
    list.className = 'bar-list';
    // Scale bars by the value aggregate when it carries a positive total
    // (e.g. returned order value per reason), otherwise by count.
    const valueTotal = groups.reduce(
      (sum, group) =>
        sum + (typeof group.value === 'number' && Number.isFinite(group.value) ? group.value : 0),
      0,
    );
    const useValue = valueTotal > 0;
    const metric = (group) =>
      useValue ? Number(group.value) || 0 : Number(group.count) || 0;
    const max = Math.max(...groups.map(metric), 1);
    for (const group of groups) {
      const item = document.createElement('li');
      item.className = 'bar-row';

      const label = document.createElement('span');
      label.className = 'bar-label';
      label.textContent = displayGroupKey(group.key);
      label.title = displayGroupKey(group.key);

      const track = document.createElement('span');
      track.className = 'bar-track';
      const fill = document.createElement('span');
      fill.className = 'bar-fill';
      fill.style.width = `${Math.max(2, Math.round((metric(group) / max) * 100))}%`;
      track.append(fill);

      const count = document.createElement('span');
      count.className = 'bar-count';
      count.textContent = useValue
        ? `${formatValue(group.value)} · ${formatShare(groupShare(groups, group))}`
        : `${formatCount(group.count)} · ${formatShare(groupShare(groups, group))}`;

      item.append(label, track, count);
      bindGroupElement(item, groups, group, opts);
      list.append(item);
    }
    return list;
  }

  function buildDonutChart(groups, opts) {
    const wrap = document.createElement('div');
    wrap.className = 'donut-wrap';

    const size = 120;
    const radius = 42;
    const circumference = 2 * Math.PI * radius;
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
    svg.setAttribute('class', 'donut-svg');
    svg.setAttribute('role', 'img');
    svg.setAttribute(
      'aria-label',
      groups.map((group) => `${displayGroupKey(group.key)} ${formatShare(groupShare(groups, group))}`).join(', '),
    );

    const segments = [];
    const legendEntries = [];

    // Hovering either the ring or the legend highlights both.
    const highlight = (key, on) => {
      for (const entry of [...segments, ...legendEntries]) {
        entry.element.classList.toggle('hot', Boolean(on) && entry.key === key);
      }
    };

    let start = 0;
    groups.forEach((group, index) => {
      const share = groupShare(groups, group);
      if (share <= 0) return;
      const length = share * circumference;
      const circle = document.createElementNS(SVG_NS, 'circle');
      circle.setAttribute('cx', size / 2);
      circle.setAttribute('cy', size / 2);
      circle.setAttribute('r', radius);
      circle.setAttribute('fill', 'none');
      circle.setAttribute('stroke-width', 20);
      circle.setAttribute('stroke-dasharray', `${length} ${Math.max(circumference - length, 0)}`);
      circle.setAttribute('stroke-dashoffset', -start);
      circle.setAttribute('transform', `rotate(-90 ${size / 2} ${size / 2})`);
      circle.setAttribute('class', `donut-seg seg-${index % CHART_COLORS.length}`);
      svg.append(circle);
      segments.push({ key: group.key, element: circle });
      bindGroupElement(circle, groups, group, {
        ...(opts || {}),
        onHover: (hovered, on) => highlight(hovered.key, on),
      });
      start += length;
    });

    const total = groups.reduce((sum, group) => sum + (Number(group.count) || 0), 0);
    const totalText = document.createElementNS(SVG_NS, 'text');
    totalText.setAttribute('x', size / 2);
    totalText.setAttribute('y', size / 2 + 1);
    totalText.setAttribute('text-anchor', 'middle');
    totalText.setAttribute('class', 'donut-total');
    totalText.textContent = formatCount(total);
    svg.append(totalText);
    wrap.append(svg);

    const legend = document.createElement('ul');
    legend.className = 'donut-legend';
    groups.forEach((group, index) => {
      const row = document.createElement('li');
      row.className = 'legend-row';
      const dot = document.createElement('span');
      dot.className = `seg-dot seg-${index % CHART_COLORS.length}`;
      const key = document.createElement('span');
      key.className = 'legend-key';
      key.textContent = displayGroupKey(group.key);
      key.title = displayGroupKey(group.key);
      const count = document.createElement('strong');
      count.className = 'legend-count';
      count.textContent = formatCount(group.count);
      const pct = document.createElement('span');
      pct.className = 'legend-pct';
      pct.textContent = formatShare(groupShare(groups, group));
      row.append(dot, key, count, pct);
      legend.append(row);
      legendEntries.push({ key: group.key, element: row });
      bindGroupElement(row, groups, group, {
        ...(opts || {}),
        onHover: (hovered, on) => highlight(hovered.key, on),
      });
    });
    wrap.append(legend);
    return wrap;
  }

  function buildColumnChart(groups, opts) {
    const chart = document.createElement('div');
    chart.className = 'col-chart';
    chart.setAttribute('role', 'img');
    chart.setAttribute(
      'aria-label',
      groups.map((group) => `${displayGroupKey(group.key)} ${formatCount(group.count)}`).join(', '),
    );
    const valueTotal = groups.reduce(
      (sum, group) =>
        sum + (typeof group.value === 'number' && Number.isFinite(group.value) ? group.value : 0),
      0,
    );
    const useValue = valueTotal > 0;
    const metric = (group) => (useValue ? Number(group.value) || 0 : Number(group.count) || 0);
    const max = Math.max(...groups.map(metric), 1);
    groups.forEach((group, index) => {
      const column = document.createElement('div');
      column.className = 'col';
      column.title = `${displayGroupKey(group.key)}: ${formatCount(group.count)} (${formatShare(groupShare(groups, group))})`;

      const value = document.createElement('span');
      value.className = 'col-value';
      value.textContent = useValue
        ? formatValue(group.value)
        : formatCount(group.count);

      const lane = document.createElement('span');
      lane.className = 'col-lane';
      const fill = document.createElement('span');
      fill.className = `col-fill seg-bg-${index % CHART_COLORS.length}`;
      fill.style.height = `${Math.max(4, Math.round((metric(group) / max) * 100))}%`;
      lane.append(fill);

      const key = document.createElement('span');
      key.className = 'col-key';
      key.textContent = displayGroupKey(group.key);
      key.title = displayGroupKey(group.key);

      column.append(value, lane, key);
      bindGroupElement(column, groups, group, opts);
      chart.append(column);
    });
    return chart;
  }

  function renderBreakdownCard(breakdown) {
    const card = document.createElement('article');
    card.className = `analysis-card${breakdown.section === 'decision' ? ' decision-card' : ''}`;

    // Per-card interaction state: sort mode, selected group, drill-down.
    const view = { sort: 'count', selectedKey: null, drill: null };

    const head = document.createElement('header');
    head.className = 'analysis-head';
    const title = document.createElement('h3');
    title.textContent = localizedText(breakdown.title);
    const tags = document.createElement('span');
    tags.className = 'analysis-tags';
    const chartTag = document.createElement('span');
    chartTag.className = 'chart-tag';
    chartTag.textContent = t(`chart_${breakdown.chart || 'bar'}`);
    const entity = document.createElement('span');
    entity.className = 'entity-tag';
    entity.textContent = breakdown.entitySet;
    tags.append(chartTag, entity);
    head.append(title, tags);

    const controls = document.createElement('div');
    const body = document.createElement('div');
    body.className = 'analysis-body';
    const foot = document.createElement('footer');
    foot.className = 'analysis-foot';
    card.append(head, controls, body, foot);

    const refresh = () => {
      renderChartControls(controls, breakdown, view, refresh);
      renderCardBody(body, breakdown, view, refresh);
      renderCardFoot(foot, breakdown, view);
    };
    refresh();
    return card;
  }

  function renderChartControls(container, breakdown, view, refresh) {
    container.replaceChildren();
    container.className = 'chart-controls';
    if (breakdown.status !== 'ok') return;
    const groups = Array.isArray(breakdown.groups) ? breakdown.groups : [];
    if (groups.length === 0) return;

    const valueTotal = groups.reduce(
      (sum, group) =>
        sum + (typeof group.value === 'number' && Number.isFinite(group.value) ? group.value : 0),
      0,
    );
    const hasValue = valueTotal > 0;
    const options = [
      { id: 'count', label: t('chart_sort_top') },
      ...(hasValue ? [{ id: 'value', label: t('chart_sort_value') }] : []),
      { id: 'name', label: t('chart_sort_name') },
    ];
    const cluster = document.createElement('div');
    cluster.className = 'chart-sort';
    for (const option of options) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `chart-btn${view.sort === option.id ? ' active' : ''}`;
      button.textContent = option.label;
      button.setAttribute('aria-pressed', String(view.sort === option.id));
      button.addEventListener('click', () => {
        view.sort = option.id;
        refresh();
      });
      cluster.append(button);
    }
    container.append(cluster);

    if (breakdown.drillGroupByField) {
      const hint = document.createElement('span');
      hint.className = 'chart-hint';
      hint.textContent = t('chart_drill_hint');
      container.append(hint);
    }
  }

  function renderCardBody(body, breakdown, view, refresh) {
    body.replaceChildren();
    if (breakdown.status !== 'ok') {
      body.append(dashboardNote(breakdown.error || t('analysis_unavailable'), true));
      return;
    }
    const groups = Array.isArray(breakdown.groups) ? breakdown.groups : [];
    if (groups.length === 0) {
      body.append(dashboardNote(t('module_no_records'), false));
      return;
    }
    if (view.drill) {
      body.append(buildDrillPanel(breakdown, view, refresh));
      return;
    }

    const sorted = sortGroups(groups, view.sort);
    const opts = {
      selectedKey: view.selectedKey,
      onSelect: (group) => {
        if (breakdown.drillGroupByField) {
          void loadDrill(breakdown, group, view, refresh);
        } else {
          view.selectedKey = view.selectedKey === group.key ? null : group.key;
          refresh();
        }
      },
    };
    if (breakdown.chart === 'donut') body.append(buildDonutChart(sorted, opts));
    else if (breakdown.chart === 'column') body.append(buildColumnChart(sorted, opts));
    else body.append(buildBarChart(sorted, opts));
  }

  function renderCardFoot(foot, breakdown, view) {
    foot.replaceChildren();
    if (breakdown.status !== 'ok') return;
    const groups = Array.isArray(breakdown.groups) ? breakdown.groups : [];

    if (groups.length > 0) {
      const top = groups.reduce((best, group) =>
        (Number(group.count) || 0) > (Number(best.count) || 0) ? group : best,
      );
      const topShare = document.createElement('span');
      topShare.textContent = t('analysis_top_share', {
        key: displayGroupKey(top.key),
        pct: formatShare(groupShare(groups, top)).replace('%', ''),
      });
      foot.append(topShare);
    }

    const groupCount = document.createElement('span');
    groupCount.textContent = t('analysis_groups', {
      n: formatCount(breakdown.groupCount ?? groups.length),
    });
    foot.append(groupCount);
    if (typeof breakdown.recordsScanned === 'number') {
      const scanned = document.createElement('span');
      scanned.textContent = t('analysis_scanned', {
        n: formatCount(breakdown.recordsScanned),
      });
      foot.append(scanned);
    }
    if (breakdown.complete === false) {
      const badge = document.createElement('span');
      badge.className = 'badge partial';
      badge.textContent = t('analysis_partial');
      foot.append(badge);
    }
    if (view.selectedKey) {
      const selected = groups.find((group) => group.key === view.selectedKey);
      if (selected) {
        const badge = document.createElement('span');
        badge.className = 'badge selected';
        badge.textContent = t('analysis_selected', {
          key: displayGroupKey(selected.key),
          n: formatCount(selected.count),
          pct: formatShare(groupShare(groups, selected)).replace('%', ''),
        });
        foot.append(badge);
      }
    }
  }

  async function loadDrill(breakdown, group, view, refresh) {
    view.drill = { key: group.key, loading: true, error: null, data: null };
    refresh();
    try {
      const data = await api(
        `/api/dashboard/analysis/${encodeURIComponent(breakdown.id)}/drilldown?key=${encodeURIComponent(group.key)}`,
      );
      view.drill = { key: group.key, loading: false, error: null, data };
    } catch (error) {
      view.drill = {
        key: group.key,
        loading: false,
        error: (error && error.message) || t('request_failed'),
        data: null,
      };
    }
    refresh();
  }

  function buildDrillPanel(breakdown, view, refresh) {
    const panel = document.createElement('div');
    panel.className = 'drill-panel';

    const head = document.createElement('div');
    head.className = 'drill-head';
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'chip-btn drill-back';
    back.textContent = `← ${t('chart_drill_back')}`;
    back.addEventListener('click', () => {
      view.drill = null;
      refresh();
    });
    const label = document.createElement('span');
    label.className = 'drill-label';
    label.textContent = t('chart_drill_of', { key: displayGroupKey(view.drill.key) });
    head.append(back, label);
    panel.append(head);

    const drill = view.drill;
    if (drill.loading) {
      panel.append(dashboardNote(t('chart_drill_loading'), false));
      return panel;
    }
    if (drill.error) {
      panel.append(dashboardNote(drill.error, true));
      return panel;
    }
    const data = drill.data;
    const groups = data && Array.isArray(data.groups) ? data.groups : [];
    if (groups.length === 0) {
      panel.append(dashboardNote(t('module_no_records'), false));
      return panel;
    }
    const sub = document.createElement('p');
    sub.className = 'drill-sub';
    sub.textContent = t('chart_drill_by', { field: data.groupByField || '' });
    panel.append(sub);
    panel.append(buildBarChart(sortGroups(groups, 'count'), {}));
    return panel;
  }

  // --- Decision support: sales vs returns ----------------------------------

  function renderDecision() {
    dom.decisionGrid.replaceChildren();
    const analysis = state.dashboard.analysis;
    if (!analysis) return;
    if (analysis.salesVsReturns) {
      dom.decisionGrid.append(renderRatioCard(analysis.salesVsReturns));
    }
    const breakdowns = Array.isArray(analysis.breakdowns) ? analysis.breakdowns : [];
    for (const breakdown of breakdowns) {
      if (breakdown.section === 'decision') {
        dom.decisionGrid.append(renderBreakdownCard(breakdown));
      }
    }
  }

  function renderRatioCard(metric) {
    const card = document.createElement('article');
    card.className = 'analysis-card ratio-card';

    const head = document.createElement('header');
    head.className = 'analysis-head';
    const title = document.createElement('h3');
    title.textContent = t('decision_ratio_title');
    const tags = document.createElement('span');
    tags.className = 'analysis-tags';
    const salesTag = document.createElement('span');
    salesTag.className = 'entity-tag';
    salesTag.textContent = metric.salesEntitySet;
    const returnTag = document.createElement('span');
    returnTag.className = 'entity-tag';
    returnTag.textContent = metric.returnEntitySet;
    tags.append(salesTag, returnTag);
    const partial = !metric.salesComplete || !metric.returnsComplete;
    if (partial && metric.status !== 'unavailable') {
      const badge = document.createElement('span');
      badge.className = 'badge partial';
      badge.textContent = t('analysis_partial');
      tags.append(badge);
    }
    head.append(title, tags);

    if (metric.status === 'unavailable') {
      card.append(head);
      card.append(dashboardNote(metric.error || t('decision_insight_unknown'), true));
      return card;
    }

    const rate =
      typeof metric.returnRate === 'number' && Number.isFinite(metric.returnRate)
        ? metric.returnRate
        : null;
    const salesCount =
      typeof metric.salesCount === 'number' && Number.isFinite(metric.salesCount)
        ? metric.salesCount
        : null;
    const returnCount =
      typeof metric.returnCount === 'number' && Number.isFinite(metric.returnCount)
        ? metric.returnCount
        : null;

    const body = document.createElement('div');
    body.className = 'ratio-body';

    const value = document.createElement('div');
    value.className = 'ratio-value';
    value.textContent = rate === null ? '—' : `${(rate * 100).toFixed(1)}%`;

    const caption = document.createElement('p');
    caption.className = 'ratio-caption';
    caption.textContent = t('decision_ratio_caption', {
      returns: formatCount(returnCount),
      sales: formatCount(salesCount),
    });

    // Proportional bar: returns segment width = return rate.
    const bar = document.createElement('div');
    bar.className = 'ratio-bar';
    bar.setAttribute('role', 'img');
    const returnPct = rate === null ? 0 : Math.min(99.5, Math.max(0.5, rate * 100));
    const salesSeg = document.createElement('span');
    salesSeg.className = 'ratio-seg sales';
    salesSeg.style.width = `${(100 - returnPct).toFixed(2)}%`;
    salesSeg.textContent = formatCount(salesCount);
    const returnsSeg = document.createElement('span');
    returnsSeg.className = 'ratio-seg returns';
    returnsSeg.style.width = `${returnPct.toFixed(2)}%`;
    returnsSeg.textContent = returnPct >= 8 ? formatCount(returnCount) : '';
    bar.append(salesSeg, returnsSeg);
    bar.setAttribute(
      'aria-label',
      `${t('decision_sales_label')}: ${formatCount(salesCount)}, ${t('decision_returns_label')}: ${formatCount(returnCount)}`,
    );

    const legend = document.createElement('div');
    legend.className = 'ratio-legend';
    const legendItem = (label, count, className) => {
      const item = document.createElement('span');
      item.className = 'ratio-legend-item';
      const dot = document.createElement('span');
      dot.className = `ratio-dot ${className}`;
      const text = document.createElement('span');
      text.textContent = `${label}: ${formatCount(count)}`;
      item.append(dot, text);
      return item;
    };
    legend.append(
      legendItem(t('decision_sales_label'), salesCount, 'sales'),
      legendItem(t('decision_returns_label'), returnCount, 'returns'),
    );

    const actions = document.createElement('div');
    actions.className = 'ratio-actions';
    const salesBtn = document.createElement('button');
    salesBtn.type = 'button';
    salesBtn.className = 'chip-btn';
    salesBtn.textContent = t('decision_view_sales');
    salesBtn.addEventListener('click', () => openModule('sales-orders'));
    salesBtn.addEventListener('pointerdown', () => { void preloadModuleRecords('sales-orders'); });
    salesBtn.addEventListener('pointerenter', () => { void preloadModuleRecords('sales-orders'); });
    const returnsBtn = document.createElement('button');
    returnsBtn.type = 'button';
    returnsBtn.className = 'chip-btn';
    returnsBtn.textContent = t('decision_view_returns');
    returnsBtn.addEventListener('click', () => openModule('return-orders'));
    returnsBtn.addEventListener('pointerdown', () => { void preloadModuleRecords('return-orders'); });
    returnsBtn.addEventListener('pointerenter', () => { void preloadModuleRecords('return-orders'); });
    actions.append(salesBtn, returnsBtn);

    const insight = document.createElement('p');
    insight.className = 'ratio-insight';
    if (rate === null) {
      insight.textContent = t('decision_insight_unknown');
      insight.classList.add('unknown');
    } else if (rate > 0.05) {
      insight.textContent = t('decision_insight_high');
      insight.classList.add('high');
    } else if (rate > 0.02) {
      insight.textContent = t('decision_insight_watch');
      insight.classList.add('watch');
    } else {
      insight.textContent = t('decision_insight_low');
      insight.classList.add('low');
    }

    body.append(value, caption, bar, legend, actions, insight);
    card.append(head, body);
    return card;
  }

  function renderModules() {
    dom.moduleGrid.replaceChildren();
    const overview = state.dashboard.overview;
    let modules = overview && Array.isArray(overview.modules) ? overview.modules : [];
    if (
      modules.length === 0 &&
      state.dashboard.modules &&
      Array.isArray(state.dashboard.modules.modules)
    ) {
      modules = state.dashboard.modules.modules.map((module) => ({
        id: module.id,
        entitySet: module.entitySet,
        title: module.title,
        description: module.description,
        category: module.category,
        featured: module.featured === true,
        count: null,
        status: 'unavailable',
      }));
    }

    if (modules.length === 0) {
      const message = state.dashboard.loading
        ? t('dashboard_loading')
        : state.dashboard.error || t('kpi_empty');
      dom.moduleGrid.append(dashboardNote(message, Boolean(state.dashboard.error)));
      return;
    }

    for (const module of modules) {
      const card = document.createElement('article');
      card.className = 'module-card';
      if (state.activeModule === module.id) card.classList.add('active');

      const top = document.createElement('div');
      top.className = 'module-card-top';
      const category = document.createElement('span');
      category.className = 'module-category';
      category.textContent = t(categoryKey(module.category));
      const stateBadge = document.createElement('span');
      stateBadge.className = `module-state ${module.status === 'ok' ? 'ok' : 'warn'}`;
      stateBadge.textContent = t(
        module.status === 'ok' ? 'module_state_ok' : 'module_state_unavailable',
      );
      top.append(category, stateBadge);

      const title = document.createElement('h3');
      title.textContent = localizedText(module.title);
      const description = document.createElement('p');
      description.textContent = localizedText(module.description);

      const foot = document.createElement('div');
      foot.className = 'module-card-foot';
      const metric = document.createElement('span');
      metric.className = 'module-metric';
      if (module.status === 'ok') {
        const strong = document.createElement('strong');
        strong.textContent = formatCount(module.count);
        const suffix = document.createElement('span');
        suffix.textContent = ` ${t('module_records_unknown').toLowerCase()}`;
        metric.append(strong, suffix);
      } else {
        metric.textContent = t('module_total_unknown');
      }
      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'module-open';
      open.textContent = t('module_browse');
      open.addEventListener('click', () => openModule(module.id));
      open.addEventListener('pointerdown', () => { void preloadModuleRecords(module.id); });
      open.addEventListener('pointerenter', () => { void preloadModuleRecords(module.id); });
      open.addEventListener('focus', () => { void preloadModuleRecords(module.id); });
      foot.append(metric, open);

      card.append(top, title, description, foot);
      if (module.status !== 'ok' && module.error) card.title = module.error;
      dom.moduleGrid.append(card);
    }
  }

  async function ensureDashboard() {
    if (state.dashboard.loaded || state.dashboard.loading) return;
    await loadDashboard();
  }

  async function loadDashboard(options) {
    if (state.dashboard.loading) return;
    const force = Boolean(options && options.force);
    state.dashboard.loading = true;
    state.dashboard.error = null;
    updateDashboardChrome();
    renderDashboard();

    try {
      const leakageParams = new URLSearchParams();
    const lf = state.leakageFilters || {};
    if (lf.dateFrom) leakageParams.set('dateFrom', lf.dateFrom);
    if (lf.dateTo) leakageParams.set('dateTo', lf.dateTo);
    if (lf.compareDateFrom) leakageParams.set('compareDateFrom', lf.compareDateFrom);
    if (lf.compareDateTo) leakageParams.set('compareDateTo', lf.compareDateTo);
    if (lf.company) leakageParams.set('company', lf.company);
    const leakageQs = leakageParams.toString();
    const results = await Promise.allSettled([
        api(`/api/dashboard/overview${force ? '?refresh=true' : ''}`),
        api('/api/dashboard/analysis'),
        api('/api/dashboard/modules'),
        api(`/api/financial-leakage/dashboard${leakageQs ? `?${leakageQs}` : ''}`),
      ]);
      const [overview, analysis, modules, leakage] = results;
      if (overview.status === 'fulfilled') state.dashboard.overview = overview.value;
      if (analysis.status === 'fulfilled') state.dashboard.analysis = analysis.value;
      if (modules.status === 'fulfilled') state.dashboard.modules = modules.value;
      if (leakage.status === 'fulfilled') { state.dashboard.financialLeakage = leakage.value; state.dashboard.financialLeakageError = null; }
      if (leakage.status === 'rejected') { state.dashboard.financialLeakageError = leakage.reason && leakage.reason.message ? leakage.reason.message : t('request_failed'); }

      const failures = results.filter((result) => result.status === 'rejected');
      state.dashboard.loaded = results.some((result) => result.status === 'fulfilled');
      if (failures.length > 0) {
        const reason = failures[0].reason;
        state.dashboard.error = reason && reason.message ? reason.message : t('request_failed');
      }
      state.dashboard.refreshedAt = new Date().toISOString();
      if (force) toast(state.dashboard.error || t('dashboard_refreshed'), Boolean(state.dashboard.error));
    } catch (error) {
      state.dashboard.error = error && error.message ? error.message : t('request_failed');
      toast(state.dashboard.error, true);
    } finally {
      state.dashboard.loading = false;
      renderDashboard();
      updateDashboardChrome();
    }
  }

  // --- Module record browser ----------------------------------------------

  const MAX_SEARCH_VALUES = 50;
  const MAX_SEARCH_VALUE_LENGTH = 2048;
  const SEARCH_VALUE_SEPARATORS = /[\n\r\t,;|]+/;
  const MODULE_SEARCH_DEBOUNCE_MS = 400;

  function splitSearchValues(value) {
    const text = String(value || '').trim();
    if (!text) return [];
    if (/^https?:\/\//i.test(text)) return [text];
    return text
      .split(SEARCH_VALUE_SEPARATORS)
      .map((part) => part.trim())
      .filter(Boolean);
  }

  function mergeSearchValues(existing, incoming) {
    const values = [];
    const seen = new Set();
    for (const value of [...splitSearchValues(existing), ...splitSearchValues(incoming)]) {
      const key = value.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      values.push(value);
      if (values.length >= MAX_SEARCH_VALUES) break;
    }
    let merged = values.join(', ');
    if (merged.length > MAX_SEARCH_VALUE_LENGTH) merged = merged.slice(0, MAX_SEARCH_VALUE_LENGTH);
    return merged;
  }

  function openScannedModule(modelId, payload) {
    const append = state.activeModule === modelId && state.records.scan && state.records.search;
    const search = append
      ? mergeSearchValues(state.records.search, payload)
      : mergeSearchValues('', payload);
    return openModule(modelId, search, true);
  }

  async function fetchModuleRecords(moduleId, request) {
    const params = new URLSearchParams();
    params.set('top', String(request.top));
    params.set('skip', String(request.skip));
    if (request.search) params.set('search', request.search);
    if (request.scan) params.set('scan', '1');
    return api(`/api/dashboard/modules/${encodeURIComponent(moduleId)}/records?${params.toString()}`);
  }

  /** Warms the cache so a module page can render rows on its first paint. */
  async function preloadModuleRecords(id) {
    if (!moduleSummary(id) && !moduleDefinition(id)) return;
    const request = { search: '', top: 25, skip: 0, scan: false };
    if (cachedModuleRecords(id, request)) return;
    const key = recordsCacheKey(id, request);
    if (moduleRecordsInFlight.has(key)) return moduleRecordsInFlight.get(key);
    const pending = fetchModuleRecords(id, request)
      .then((data) => { rememberModuleRecords(id, request, data); })
      .catch(() => {
        // The normal open path retries and surfaces the error to the user.
      })
      .finally(() => { moduleRecordsInFlight.delete(key); });
    moduleRecordsInFlight.set(key, pending);
    return pending;
  }

  function dashboardModuleIds() {
    const ids = [];
    const seen = new Set();
    const overviewModules =
      state.dashboard.overview && Array.isArray(state.dashboard.overview.modules)
        ? state.dashboard.overview.modules
        : [];
    const catalogModules =
      state.dashboard.modules && Array.isArray(state.dashboard.modules.modules)
        ? state.dashboard.modules.modules
        : [];
    for (const module of [...overviewModules, ...catalogModules]) {
      const id = module && module.id;
      if (typeof id !== 'string' || seen.has(id)) continue;
      seen.add(id);
      ids.push(id);
    }
    return ids;
  }

  /** Preloads the default page for every dashboard module without blocking the UI. */
  async function preloadDashboardModuleRecords() {
    const ids = dashboardModuleIds();
    let next = 0;
    async function worker() {
      while (next < ids.length) {
        await preloadModuleRecords(ids[next++]);
      }
    }
    await Promise.all(
      Array.from(
        { length: Math.min(MODULE_PRELOAD_CONCURRENCY, ids.length) },
        () => worker(),
      ),
    );
  }

  function openModule(id, initialSearch = '', scan = false) {
    const summary = moduleSummary(id);
    const definition = moduleDefinition(id);
    if (!summary && !definition) return;
    cancelModuleSearchTimer();
    const request = { search: initialSearch, top: 25, skip: 0, scan };
    const cached = cachedModuleRecords(id, request);
    state.activeModule = id;
    state.records = {
      ...freshRecordsState(),
      loading: !cached,
      search: initialSearch,
      scan,
      data: cached,
    };
    dom.moduleSearchInput.value = initialSearch;
    const modulePath = `/modules/${encodeURIComponent(id)}`;
    if (window.location.pathname !== modulePath) window.history.pushState({ module: id }, '', modulePath);
    setView('module', { silent: true });
    dom.moduleBrowser.hidden = false;
    renderDashboard();
    if (cached) return Promise.resolve();
    return loadModuleRecords();
  }

  function closeModule() {
    cancelModuleSearchTimer();
    if (window.location.pathname.startsWith('/modules/')) window.history.replaceState({}, '', '/');
    state.activeModule = null;
    state.records = freshRecordsState();
    dom.moduleBrowser.hidden = true;
    dom.moduleBrowserTitle.textContent = '';
    dom.moduleBrowserDescription.textContent = '';
    dom.moduleBrowserCategory.textContent = '';
    dom.moduleBrowserCount.textContent = '';
    dom.moduleSearchInput.value = '';
    dom.moduleTableWrap.replaceChildren();
    dom.modulePageInfo.textContent = '';
    dom.modulePageControls.replaceChildren();
    dom.modulePageSize.value = '25';
    dom.moduleSelectionBar.hidden = true;
    setView('dashboard', { silent: true });
    renderModules();
  }

  function renderModuleBrowser() {
    if (!state.activeModule) return;
    const summary = moduleSummary(state.activeModule);
    const definition = moduleDefinition(state.activeModule);
    const title = summary ? summary.title : definition ? definition.title : null;
    const description = summary ? summary.description : definition ? definition.description : null;
    const category = summary ? summary.category : definition ? definition.category : '';
    const entitySet = summary ? summary.entitySet : definition ? definition.entitySet : '';

    dom.moduleBrowser.hidden = false;
    dom.moduleBrowserTitle.textContent = localizedText(title) || state.activeModule;
    dom.moduleBrowserDescription.textContent = localizedText(description) || '';
    dom.moduleBrowserCategory.textContent = category
      ? `${t(categoryKey(category))} · ${entitySet}`
      : entitySet;

    const supportsSearch = Boolean(
      definition && (definition.searchField || (Array.isArray(definition.scanFields) && definition.scanFields.length > 0)),
    );
    dom.moduleSearch.hidden = !supportsSearch;
    dom.moduleSearchInput.disabled = !supportsSearch;
    dom.moduleSearchClear.disabled = !supportsSearch || !dom.moduleSearchInput.value.trim();
    if (!supportsSearch) {
      cancelModuleSearchTimer();
      dom.moduleSearchInput.value = '';
    }

    const data = state.records.data;
    if (data && data.module) {
      dom.moduleBrowserCount.textContent =
        typeof data.total === 'number'
          ? t('module_records', { n: formatCount(data.total) })
          : t('module_records_unknown');
    } else {
      dom.moduleBrowserCount.textContent = '';
    }

    renderModuleTable();
    renderModulePager();
    renderSelectionBar();
  }

  function moduleRecordKey(record, columns, index, skip, seen) {
    let key = '';
    if (record && typeof record === 'object') {
      const keyColumn = columns.find((column) => /id|code|number/i.test(column.name));
      if (keyColumn) {
        const value = record[keyColumn.name];
        if (value !== null && value !== undefined && value !== '') {
          key = `${keyColumn.name}:${String(value)}`;
        }
      }
    }
    if (!key || seen.has(key)) key = `row:${skip + index}`;
    seen.add(key);
    return key;
  }

  function renderSelectionBar() {
    const count = state.records.selected.size;
    dom.moduleSelectionBar.hidden = !state.activeModule || count === 0;
    dom.moduleSelectionCount.textContent = t('selected_count', { n: formatCount(count) });
    dom.moduleExport.disabled = state.records.exporting;
    dom.moduleSelectionClear.disabled = state.records.exporting;
  }

  function syncSelectionUi() {
    const checkboxes = Array.from(dom.moduleTableWrap.querySelectorAll('input.row-select'));
    const selectAll = dom.moduleTableWrap.querySelector('input.row-select-all');
    const selectedOnPage = checkboxes.filter(
      (box) => state.records.selected.has(box.dataset.key),
    ).length;
    if (selectAll) {
      selectAll.checked = checkboxes.length > 0 && selectedOnPage === checkboxes.length;
      selectAll.indeterminate = selectedOnPage > 0 && selectedOnPage < checkboxes.length;
    }
    renderSelectionBar();
  }

  function setRecordSelection(key, checked) {
    if (!key) return false;
    if (checked) {
      if (state.records.selected.has(key)) return true;
      const record = state.records.rowByKey.get(key);
      if (!record) return false;
      if (state.records.selected.size >= MAX_EXPORT_ROWS) {
        toast(t('export_limit', { n: formatCount(MAX_EXPORT_ROWS) }), true);
        return false;
      }
      state.records.selected.set(key, record);
    } else {
      state.records.selected.delete(key);
    }
    return true;
  }

  function setPageSelection(checked) {
    for (const box of dom.moduleTableWrap.querySelectorAll('input.row-select')) {
      if (box.checked === checked) continue;
      box.checked = setRecordSelection(box.dataset.key, checked) ? checked : !checked;
    }
    syncSelectionUi();
  }

  function clearModuleSelection() {
    state.records.selected.clear();
    for (const box of dom.moduleTableWrap.querySelectorAll('input.row-select')) box.checked = false;
    syncSelectionUi();
  }

  async function exportSelectedRecords() {
    if (state.records.exporting || !state.activeModule || state.records.selected.size === 0) return;
    const data = state.records.data;
    if (!data) return;

    const count = state.records.selected.size;
    state.records.exporting = true;
    dom.moduleExport.textContent = t('exporting');
    renderSelectionBar();
    try {
      const result = await postBinary(
        `/api/dashboard/modules/${encodeURIComponent(state.activeModule)}/records/export`,
        {
          moduleId: state.activeModule,
          columns: data.columns,
          records: Array.from(state.records.selected.values()),
          search: state.records.search,
        },
      );
      saveBlob(result.blob, result.filename);
      toast(t('export_done', { n: formatCount(count) }));
    } catch (error) {
      toast(error && error.message ? error.message : t('export_failed'), true);
    } finally {
      state.records.exporting = false;
      dom.moduleExport.textContent = t('export_selected');
      renderSelectionBar();
    }
  }

  function renderModuleTable() {
    dom.moduleTableWrap.replaceChildren();
    if (state.records.error) {
      dom.moduleTableWrap.append(
        dashboardNote(state.records.error || t('module_records_error'), true),
      );
    }

    const data = state.records.data;
    const records = data && Array.isArray(data.records) ? data.records : [];
    if (records.length === 0) {
      if (!state.records.error) {
        dom.moduleTableWrap.append(
          dashboardNote(state.records.loading ? t('module_loading') : t('module_no_records'), false),
        );
      }
      return;
    }

    const columns =
      Array.isArray(data.columns) && data.columns.length > 0
        ? data.columns
        : Object.keys(records[0] || {}).map((name) => ({ name, kind: 'unknown' }));
    const skip = typeof data.skip === 'number' ? data.skip : state.records.skip;
    const seenKeys = new Set();
    state.records.rowByKey = new Map();

    const wrap = document.createElement('div');
    wrap.className = 'data-table-wrap module-table';
    wrap.setAttribute('aria-busy', state.records.loading ? 'true' : 'false');
    const table = document.createElement('table');
    table.className = 'data-table';
    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    const selectHead = document.createElement('th');
    selectHead.className = 'select-col';
    const selectAll = document.createElement('input');
    selectAll.type = 'checkbox';
    selectAll.className = 'row-select-all';
    selectAll.setAttribute('aria-label', t('select_all_page'));
    selectHead.append(selectAll);
    headRow.append(selectHead);
    for (const column of columns) {
      const th = document.createElement('th');
      th.textContent = humanizeField(column.name);
      th.title = column.name;
      headRow.append(th);
    }
    thead.append(headRow);

    const tbody = document.createElement('tbody');
    for (const [index, record] of records.entries()) {
      const tr = document.createElement('tr');
      const key = moduleRecordKey(record, columns, index, skip, seenKeys);
      state.records.rowByKey.set(key, record || {});
      tr.dataset.rowKey = key;

      const selectCell = document.createElement('td');
      selectCell.className = 'select-col';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'row-select';
      checkbox.dataset.key = key;
      checkbox.checked = state.records.selected.has(key);
      checkbox.setAttribute('aria-label', t('select_row', { n: skip + index + 1 }));
      selectCell.append(checkbox);
      tr.append(selectCell);

      for (const column of columns) {
        const td = document.createElement('td');
        const value = record ? record[column.name] : null;
        td.textContent = formatCell(value, column.kind);
        if (column.kind === 'number') td.className = 'num';
        tr.append(td);
      }
      tbody.append(tr);
    }

    const visibleKeys = Array.from(state.records.rowByKey.keys());
    const selectedOnPage = visibleKeys.filter((key) => state.records.selected.has(key)).length;
    selectAll.checked = visibleKeys.length > 0 && selectedOnPage === visibleKeys.length;
    selectAll.indeterminate = selectedOnPage > 0 && selectedOnPage < visibleKeys.length;

    table.append(thead, tbody);
    wrap.append(table);
    dom.moduleTableWrap.append(wrap);

    if (state.records.loading) {
      const status = document.createElement('p');
      status.className = 'module-table-status';
      status.setAttribute('role', 'status');
      status.textContent = t('module_loading');
      dom.moduleTableWrap.append(status);
    }
  }

  function modulePageCount() {
    const data = state.records.data;
    const total = data && typeof data.total === 'number' ? data.total : null;
    const pageSize = state.records.top > 0 ? state.records.top : 25;
    return total !== null ? Math.max(1, Math.ceil(total / pageSize)) : null;
  }

  function modulePageWindow(currentPage, pageCount) {
    if (pageCount === null) return [currentPage];
    if (pageCount <= 5) return Array.from({ length: pageCount }, (_, index) => index + 1);

    const pages = new Set([1, pageCount, currentPage - 1, currentPage, currentPage + 1]);
    const sorted = [...pages]
      .filter((page) => page >= 1 && page <= pageCount)
      .sort((a, b) => a - b);
    const result = [];
    for (const page of sorted) {
      const previous = result[result.length - 1];
      if (typeof previous === 'number' && page - previous > 1) result.push('…');
      result.push(page);
    }
    return result;
  }

  function createPageButton(label, options = {}) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pager-btn';
    button.textContent = label;
    if (options.ariaLabel) button.setAttribute('aria-label', options.ariaLabel);
    if (options.action) button.dataset.pageAction = options.action;
    if (typeof options.page === 'number') button.dataset.pageIndex = String(options.page);
    if (options.disabled) button.disabled = true;
    if (options.current) button.setAttribute('aria-current', 'page');
    return button;
  }

  function renderModulePager() {
    const data = state.records.data;
    const loading = state.records.loading;
    const records = data && Array.isArray(data.records) ? data.records : [];
    const pageSize = state.records.top > 0 ? state.records.top : 25;
    const skip = data && typeof data.skip === 'number' ? data.skip : state.records.skip;
    const total = data && typeof data.total === 'number' ? data.total : null;
    const from = records.length > 0 ? skip + 1 : 0;
    const to = skip + records.length;
    const pageCount = modulePageCount();
    const currentPage = Math.floor(skip / pageSize) + 1;
    const hasNext = Boolean(data && data.hasMore);
    const rtl = state.lang === 'ar';

    if (dom.modulePageSize.value !== String(pageSize)) dom.modulePageSize.value = String(pageSize);
    dom.modulePager.setAttribute('aria-busy', loading ? 'true' : 'false');

    if (records.length === 0) {
      dom.modulePageInfo.textContent = '';
    } else if (total !== null) {
      dom.modulePageInfo.textContent = t('page_info', {
        from: formatCount(from),
        to: formatCount(to),
        total: formatCount(total),
      });
    } else {
      dom.modulePageInfo.textContent = t('page_info_unknown', {
        from: formatCount(from),
        to: formatCount(to),
      });
    }

    if (records.length === 0) {
      dom.modulePageControls.replaceChildren();
      return;
    }

    const controls = [
      createPageButton(rtl ? '»' : '«', {
        ariaLabel: t('first'),
        action: 'first',
        disabled: loading || skip <= 0,
      }),
      createPageButton(rtl ? '›' : '‹', {
        ariaLabel: t('previous'),
        action: 'prev',
        disabled: loading || skip <= 0,
      }),
    ];

    for (const page of modulePageWindow(currentPage, pageCount)) {
      if (page === '…') {
        const ellipsis = document.createElement('span');
        ellipsis.className = 'pager-ellipsis';
        ellipsis.textContent = '…';
        ellipsis.setAttribute('aria-hidden', 'true');
        controls.push(ellipsis);
        continue;
      }
      controls.push(
        createPageButton(String(page), {
          ariaLabel: t('page_label', { n: page }),
          page,
          current: page === currentPage,
          disabled: loading || page === currentPage,
        }),
      );
    }

    controls.push(
      createPageButton(rtl ? '‹' : '›', {
        ariaLabel: t('next'),
        action: 'next',
        disabled: loading || !hasNext,
      }),
      createPageButton(rtl ? '«' : '»', {
        ariaLabel: t('last'),
        action: 'last',
        disabled: loading || !hasNext || pageCount === null || currentPage >= pageCount,
      }),
    );

    dom.modulePageControls.replaceChildren(...controls);
  }

  async function loadModuleRecords() {
    if (!state.activeModule) return;
    const moduleId = state.activeModule;
    const request = {
      search: state.records.search,
      top: state.records.top,
      skip: state.records.skip,
      scan: state.records.scan,
    };
    const cached = cachedModuleRecords(moduleId, request);
    if (cached) {
      state.records.data = cached;
      state.records.error = null;
      state.records.loading = false;
      renderModuleBrowser();
      return;
    }

    const requestId = ++moduleRecordsRequestId;
    state.records.loading = true;
    state.records.error = null;
    renderModuleBrowser();

    try {
      const data = await fetchModuleRecords(moduleId, request);
      if (state.activeModule !== moduleId || requestId !== moduleRecordsRequestId) return;
      rememberModuleRecords(moduleId, request, data);
      state.records.data = data;
      state.records.error = null;
      if (typeof data.top === 'number') state.records.top = data.top;
      if (typeof data.skip === 'number') state.records.skip = data.skip;
    } catch (error) {
      if (state.activeModule !== moduleId || requestId !== moduleRecordsRequestId) return;
      // Keep the last successfully loaded rows on screen. The error is shown
      // above the table, so a failed refresh never blanks the data view.
      state.records.error = error && error.message ? error.message : t('module_records_error');
    } finally {
      if (state.activeModule === moduleId && requestId === moduleRecordsRequestId) {
        state.records.loading = false;
        renderModuleBrowser();
      }
    }
  }

  function cancelModuleSearchTimer() {
    if (moduleSearchTimer === null) return;
    window.clearTimeout(moduleSearchTimer);
    moduleSearchTimer = null;
  }

  function applyModuleSearch(value) {
    if (!state.activeModule) return;
    const nextSearch = String(value || '').trim();
    if (nextSearch === state.records.search && !state.records.error) {
      renderModuleBrowser();
      return;
    }
    state.records.search = nextSearch;
    state.records.scan = false;
    state.records.skip = 0;
    state.records.selected.clear();
    state.records.rowByKey.clear();
    void loadModuleRecords();
  }

  function scheduleModuleSearch() {
    if (!state.activeModule) return;
    cancelModuleSearchTimer();
    dom.moduleSearchClear.disabled = !dom.moduleSearchInput.value.trim();
    moduleSearchTimer = window.setTimeout(() => {
      moduleSearchTimer = null;
      if (!state.activeModule) return;
      applyModuleSearch(dom.moduleSearchInput.value);
    }, MODULE_SEARCH_DEBOUNCE_MS);
  }

  function submitModuleSearch(event) {
    event.preventDefault();
    cancelModuleSearchTimer();
    if (!state.activeModule) return;
    applyModuleSearch(dom.moduleSearchInput.value);
  }

  function clearModuleSearch() {
    cancelModuleSearchTimer();
    if (!state.activeModule) return;
    state.records.search = '';
    state.records.scan = false;
    state.records.skip = 0;
    state.records.selected.clear();
    state.records.rowByKey.clear();
    dom.moduleSearchInput.value = '';
    dom.moduleSearchClear.disabled = true;
    void loadModuleRecords();
  }

  // --- Uploaded Excel table ------------------------------------------------

  function formatSpreadsheetCell(value, kind) {
    if (value === null || value === undefined) return '—';
    if (kind === 'date' && typeof value === 'string') return formatDateTime(value) || value;
    if (typeof value === 'boolean') return value ? t('yes') : t('no');
    if (kind === 'number') return numberFormat(value);
    return String(value);
  }

  function addSpreadsheetTerm(terms, seen, raw) {
    const text = String(raw || '').trim();
    if (!text || seen.has(text.toLowerCase())) return;
    seen.add(text.toLowerCase());
    if (terms.length < MAX_SEARCH_VALUES) terms.push(text);
  }

  function spreadsheetScanTerms(value) {
    const text = String(value || '').trim();
    const terms = [];
    const seen = new Set();
    if (!text) return terms;
    if (/^https?:\/\//i.test(text)) {
      addSpreadsheetTerm(terms, seen, text);
      try {
        const url = new URL(text);
        for (const item of url.searchParams.values()) addSpreadsheetTerm(terms, seen, item);
        const last = url.pathname.split('/').filter(Boolean).at(-1);
        if (last) addSpreadsheetTerm(terms, seen, decodeURIComponent(last));
      } catch {
        // The original scanned text is still a usable search value.
      }
      return terms;
    }
    for (const part of text.split(SEARCH_VALUE_SEPARATORS)) addSpreadsheetTerm(terms, seen, part);
    return terms;
  }

  function spreadsheetFilteredEntries() {
    const table = state.spreadsheet.table;
    if (!table || !Array.isArray(table.rows)) return [];
    const terms = spreadsheetScanTerms(state.spreadsheet.search);
    if (terms.length === 0) {
      return table.rows.map((row, index) => ({ row, index }));
    }
    const needles = terms.map((term) => term.toLowerCase());
    const keys =
      state.spreadsheet.scanColumn === 'all'
        ? table.columns.map((column) => column.key)
        : [state.spreadsheet.scanColumn];
    return table.rows
      .map((row, index) => ({ row, index }))
      .filter(({ row }) =>
        keys.some((key) => {
          const value = String(row && row[key] !== null && row[key] !== undefined ? row[key] : '')
            .trim()
            .toLowerCase();
          return needles.some((needle) => value === needle);
        }),
      );
  }

  function spreadsheetStatusText() {
    if (state.spreadsheet.error) return state.spreadsheet.error;
    if (state.spreadsheet.loading) return t('spreadsheet_uploading');
    const table = state.spreadsheet.table;
    if (!table) return t('spreadsheet_upload_hint');
    let text = t('spreadsheet_upload_done', {
      n: formatCount(table.rowCount),
      name: table.name,
    });
    if (table.truncated) text = `${text} ${t('spreadsheet_truncated')}`;
    if (Array.isArray(table.ignoredSheets) && table.ignoredSheets.length > 0) {
      text = `${text} ${t('spreadsheet_sheet_notice', {
        name: table.sheetName,
        n: formatCount(table.ignoredSheets.length),
      })}`;
    }
    return text;
  }

  function renderSpreadsheetScanOptions() {
    const table = state.spreadsheet.table;
    const select = dom.spreadsheetScanColumn;
    if (!table) {
      select.replaceChildren();
      delete select.dataset.tableId;
      delete select.dataset.lang;
      return;
    }
    if (select.dataset.tableId !== table.id || select.dataset.lang !== state.lang) {
      const all = document.createElement('option');
      all.value = 'all';
      all.textContent = t('spreadsheet_scan_all');
      const options = [all];
      for (const column of table.columns) {
        const option = document.createElement('option');
        option.value = column.key;
        option.textContent = column.label;
        options.push(option);
      }
      select.replaceChildren(...options);
      select.dataset.tableId = table.id;
      select.dataset.lang = state.lang;
    }
    select.value = state.spreadsheet.scanColumn;
    if (!select.value) {
      select.value = 'all';
      state.spreadsheet.scanColumn = 'all';
    }
  }

  function renderSpreadsheetTable() {
    dom.spreadsheetTableWrap.replaceChildren();
    const table = state.spreadsheet.table;
    if (state.spreadsheet.error) {
      dom.spreadsheetTableWrap.append(dashboardNote(state.spreadsheet.error, true));
    }
    if (!table) {
      if (!state.spreadsheet.error) dom.spreadsheetTableWrap.append(dashboardNote(t('spreadsheet_upload_hint'), false));
      return;
    }

    const entries = spreadsheetFilteredEntries();
    if (entries.length === 0) {
      dom.spreadsheetTableWrap.append(
        dashboardNote(
          state.spreadsheet.search ? t('spreadsheet_no_match') : t('spreadsheet_no_rows'),
          false,
        ),
      );
      return;
    }

    const pageSize = state.spreadsheet.top > 0 ? state.spreadsheet.top : 25;
    const skip = Math.min(state.spreadsheet.skip, Math.max(0, Math.floor((entries.length - 1) / pageSize) * pageSize));
    const pageEntries = entries.slice(skip, skip + pageSize);
    const wrap = document.createElement('div');
    wrap.className = 'data-table-wrap module-table spreadsheet-table';
    wrap.setAttribute('aria-busy', state.spreadsheet.loading ? 'true' : 'false');
    const tableEl = document.createElement('table');
    tableEl.className = 'data-table';
    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    const selectHead = document.createElement('th');
    selectHead.className = 'select-col';
    const selectAll = document.createElement('input');
    selectAll.type = 'checkbox';
    selectAll.className = 'row-select-all';
    selectAll.setAttribute('aria-label', t('select_all_page'));
    selectHead.append(selectAll);
    headRow.append(selectHead);
    for (const column of table.columns) {
      const th = document.createElement('th');
      th.textContent = column.label;
      th.title = column.label;
      headRow.append(th);
    }
    thead.append(headRow);

    const tbody = document.createElement('tbody');
    for (const { row, index } of pageEntries) {
      const tr = document.createElement('tr');
      const key = `row:${index}`;
      tr.dataset.rowKey = key;
      const selectCell = document.createElement('td');
      selectCell.className = 'select-col';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'row-select';
      checkbox.dataset.key = key;
      checkbox.checked = state.spreadsheet.selected.has(key);
      checkbox.setAttribute('aria-label', t('select_row', { n: index + 1 }));
      selectCell.append(checkbox);
      tr.append(selectCell);
      for (const column of table.columns) {
        const td = document.createElement('td');
        td.textContent = formatSpreadsheetCell(row ? row[column.key] : null, column.kind);
        if (column.kind === 'number') td.className = 'num';
        tr.append(td);
      }
      tbody.append(tr);
    }
    tableEl.append(thead, tbody);
    wrap.append(tableEl);
    dom.spreadsheetTableWrap.append(wrap);

    const selectedOnPage = pageEntries.filter(({ index }) => state.spreadsheet.selected.has(`row:${index}`)).length;
    selectAll.checked = pageEntries.length > 0 && selectedOnPage === pageEntries.length;
    selectAll.indeterminate = selectedOnPage > 0 && selectedOnPage < pageEntries.length;

    if (state.spreadsheet.scan && state.spreadsheet.search) {
      const status = document.createElement('p');
      status.className = 'module-table-status spreadsheet-scan-status';
      status.setAttribute('role', 'status');
      status.textContent = t('spreadsheet_scan_active', {
        n: formatCount(spreadsheetScanTerms(state.spreadsheet.search).length),
      });
      dom.spreadsheetTableWrap.append(status);
    }
  }

  function renderSpreadsheetPager() {
    const table = state.spreadsheet.table;
    const entries = spreadsheetFilteredEntries();
    if (!table || entries.length === 0) {
      dom.spreadsheetPager.hidden = true;
      dom.spreadsheetPageInfo.textContent = '';
      dom.spreadsheetPageControls.replaceChildren();
      return;
    }
    dom.spreadsheetPager.hidden = false;
    const pageSize = state.spreadsheet.top > 0 ? state.spreadsheet.top : 25;
    const lastSkip = Math.max(0, Math.floor((entries.length - 1) / pageSize) * pageSize);
    const skip = Math.min(state.spreadsheet.skip, lastSkip);
    state.spreadsheet.skip = skip;
    const pageCount = Math.max(1, Math.ceil(entries.length / pageSize));
    const currentPage = Math.floor(skip / pageSize) + 1;
    const rtl = state.lang === 'ar';

    if (dom.spreadsheetPageSize.value !== String(pageSize)) dom.spreadsheetPageSize.value = String(pageSize);
    dom.spreadsheetPager.setAttribute('aria-busy', state.spreadsheet.loading ? 'true' : 'false');
    dom.spreadsheetPageInfo.textContent = t('page_info', {
      from: formatCount(skip + 1),
      to: formatCount(Math.min(skip + pageSize, entries.length)),
      total: formatCount(entries.length),
    });

    const controls = [
      createPageButton(rtl ? '»' : '«', { ariaLabel: t('first'), action: 'first', disabled: skip <= 0 }),
      createPageButton(rtl ? '›' : '‹', { ariaLabel: t('previous'), action: 'prev', disabled: skip <= 0 }),
    ];
    for (const page of modulePageWindow(currentPage, pageCount)) {
      if (page === '…') {
        const ellipsis = document.createElement('span');
        ellipsis.className = 'pager-ellipsis';
        ellipsis.textContent = '…';
        ellipsis.setAttribute('aria-hidden', 'true');
        controls.push(ellipsis);
        continue;
      }
      controls.push(
        createPageButton(String(page), {
          ariaLabel: t('page_label', { n: page }),
          page,
          current: page === currentPage,
          disabled: page === currentPage,
        }),
      );
    }
    controls.push(
      createPageButton(rtl ? '‹' : '›', { ariaLabel: t('next'), action: 'next', disabled: skip + pageSize >= entries.length }),
      createPageButton(rtl ? '«' : '»', {
        ariaLabel: t('last'),
        action: 'last',
        disabled: currentPage >= pageCount,
      }),
    );
    dom.spreadsheetPageControls.replaceChildren(...controls);
  }

  function renderSpreadsheetSelectionBar() {
    const count = state.spreadsheet.selected.size;
    dom.spreadsheetSelectionBar.hidden = !state.spreadsheet.table || count === 0;
    dom.spreadsheetSelectionCount.textContent = t('selected_count', { n: formatCount(count) });
    dom.spreadsheetExport.textContent = t(state.spreadsheet.exporting ? 'exporting' : 'export_selected');
    dom.spreadsheetExport.disabled = state.spreadsheet.exporting;
    dom.spreadsheetSelectionClear.disabled = state.spreadsheet.exporting;
  }

  function syncSpreadsheetSelectionUi() {
    const checkboxes = Array.from(dom.spreadsheetTableWrap.querySelectorAll('input.row-select'));
    const selectAll = dom.spreadsheetTableWrap.querySelector('input.row-select-all');
    const selectedOnPage = checkboxes.filter((box) => state.spreadsheet.selected.has(box.dataset.key)).length;
    if (selectAll) {
      selectAll.checked = checkboxes.length > 0 && selectedOnPage === checkboxes.length;
      selectAll.indeterminate = selectedOnPage > 0 && selectedOnPage < checkboxes.length;
    }
    renderSpreadsheetSelectionBar();
  }

  function setSpreadsheetSelection(key, checked) {
    if (!key) return false;
    if (checked) {
      if (state.spreadsheet.selected.has(key)) return true;
      const row = state.spreadsheet.rowByKey.get(key);
      if (!row) return false;
      if (state.spreadsheet.selected.size >= MAX_EXPORT_ROWS) {
        toast(t('export_limit', { n: formatCount(MAX_EXPORT_ROWS) }), true);
        return false;
      }
      state.spreadsheet.selected.set(key, row);
    } else {
      state.spreadsheet.selected.delete(key);
    }
    return true;
  }

  function setSpreadsheetPageSelection(checked) {
    for (const box of dom.spreadsheetTableWrap.querySelectorAll('input.row-select')) {
      if (box.checked === checked) continue;
      box.checked = setSpreadsheetSelection(box.dataset.key, checked) ? checked : !checked;
    }
    syncSpreadsheetSelectionUi();
  }

  function clearSpreadsheetSelection() {
    state.spreadsheet.selected.clear();
    for (const box of dom.spreadsheetTableWrap.querySelectorAll('input.row-select')) box.checked = false;
    syncSpreadsheetSelectionUi();
  }

  function renderSpreadsheet() {
    if (!dom.spreadsheetView) return;
    const table = state.spreadsheet.table;
    dom.spreadsheetReplaceBtn.hidden = !table;
    dom.spreadsheetUploadBtn.hidden = Boolean(table);
    dom.spreadsheetControls.hidden = !table;
    dom.spreadsheetFileName.textContent = table
      ? `${table.name} · ${t('spreadsheet_records', { n: formatCount(table.rowCount) })}`
      : '';
    const statusText = spreadsheetStatusText();
    if (dom.spreadsheetUploadStatus.textContent !== statusText) dom.spreadsheetUploadStatus.textContent = statusText;
    dom.spreadsheetUploadStatus.classList.toggle('error', Boolean(state.spreadsheet.error));
    if (dom.spreadsheetSearchInput.value !== state.spreadsheet.search) {
      dom.spreadsheetSearchInput.value = state.spreadsheet.search;
    }
    dom.spreadsheetScanClear.disabled = !state.spreadsheet.search;
    renderSpreadsheetScanOptions();
    renderSpreadsheetTable();
    renderSpreadsheetPager();
    renderSpreadsheetSelectionBar();
  }

  async function uploadSpreadsheetFile(file) {
    if (!file) return;
    const name = String(file.name || '');
    const looksLikeExcel = EXCEL_MIME_TYPES.has(file.type) || /\.xls[mx]$/i.test(name);
    if (!looksLikeExcel) {
      toast(t('spreadsheet_file_type'), true);
      return;
    }
    if (file.size > SPREADSHEET_MAX_BYTES) {
      toast(t('spreadsheet_file_too_large'), true);
      return;
    }
    state.spreadsheet.loading = true;
    state.spreadsheet.error = null;
    renderSpreadsheet();
    try {
      const url = await readFileAsDataUrl(file);
      const table = await api('/api/spreadsheets/upload', { method: 'POST', body: { name, url } });
      if (!table || !Array.isArray(table.columns) || !Array.isArray(table.rows)) {
        throw new Error(t('spreadsheet_upload_error'));
      }
      state.spreadsheet = { ...freshSpreadsheetState(), table };
      for (const [index, row] of table.rows.entries()) {
        state.spreadsheet.rowByKey.set(`row:${index}`, row);
      }
      toast(
        t('spreadsheet_upload_done', { n: formatCount(table.rowCount), name: table.name }),
      );
    } catch (error) {
      state.spreadsheet.error = error && error.message ? error.message : t('spreadsheet_upload_error');
      toast(state.spreadsheet.error, true);
    } finally {
      state.spreadsheet.loading = false;
      dom.spreadsheetFileInput.value = '';
      renderSpreadsheet();
    }
  }

  function applySpreadsheetTextSearch(value) {
    if (!state.spreadsheet.table) return;
    const search = String(value || '').trim();
    state.spreadsheet.search = search;
    state.spreadsheet.scan = Boolean(search);
    state.spreadsheet.skip = 0;
    renderSpreadsheet();
  }

  function applySpreadsheetScan(payload) {
    if (!state.spreadsheet.table) {
      toast(t('spreadsheet_no_table'), true);
      return;
    }
    const search = mergeSearchValues(state.spreadsheet.search, payload);
    if (!search) return;
    state.spreadsheet.search = search;
    state.spreadsheet.scan = true;
    state.spreadsheet.skip = 0;
    if (state.view !== 'spreadsheet') setView('spreadsheet', { silent: true });
    renderSpreadsheet();
  }

  function clearSpreadsheetScan() {
    state.spreadsheet.search = '';
    state.spreadsheet.scan = false;
    state.spreadsheet.skip = 0;
    renderSpreadsheet();
  }

  async function exportSelectedSpreadsheetRows() {
    const table = state.spreadsheet.table;
    if (state.spreadsheet.exporting || !table || state.spreadsheet.selected.size === 0) return;
    const count = state.spreadsheet.selected.size;
    state.spreadsheet.exporting = true;
    renderSpreadsheetSelectionBar();
    try {
      const result = await postBinary('/api/spreadsheets/export', {
        name: table.name,
        sheetName: table.sheetName,
        columns: table.columns,
        records: Array.from(state.spreadsheet.selected.values()),
        scan: state.spreadsheet.search,
      });
      saveBlob(result.blob, result.filename);
      toast(t('export_done', { n: formatCount(count) }));
    } catch (error) {
      toast(error && error.message ? error.message : t('export_failed'), true);
    } finally {
      state.spreadsheet.exporting = false;
      renderSpreadsheetSelectionBar();
    }
  }

  function stopScanner() {
    state.scannerGeneration += 1;
    if (state.scannerControls) state.scannerControls.stop();
    state.scannerControls = null;
    if (dom.scanVideo.srcObject) {
      for (const track of dom.scanVideo.srcObject.getTracks()) track.stop();
      dom.scanVideo.srcObject = null;
    }
    dom.scanStart.disabled = false;
  }

  async function openScanner() {
    if (!state.dashboard.modules) await loadDashboard();
    const modules = state.dashboard.modules && state.dashboard.modules.modules;
    const searchable = Array.isArray(modules) ? modules.filter((module) => Array.isArray(module.scanFields) && module.scanFields.length > 0) : [];
    dom.scanModel.replaceChildren();
    if (state.spreadsheet.table) {
      const option = document.createElement('option');
      option.value = UPLOAD_SCAN_MODEL_ID;
      option.textContent = t('spreadsheet_scan_target');
      dom.scanModel.append(option);
    }
    for (const module of searchable) {
      const option = document.createElement('option');
      option.value = module.id;
      option.textContent = localizedText(module.title) || module.id;
      dom.scanModel.append(option);
    }
    const suggested =
      state.view === 'spreadsheet' && state.spreadsheet.table
        ? UPLOAD_SCAN_MODEL_ID
        : searchable.find((module) => module.id === state.activeModule) || searchable[0];
    if (suggested) dom.scanModel.value = suggested.id;
    const arabic = state.lang === 'ar';
    $('scan-model-label').textContent = arabic ? 'الجدول أو النموذج' : 'Table or model';
    $('scanner-title').textContent = arabic ? 'امسح رمز منتج أو سجل' : 'Scan a product or record code';
    $('scanner-help').textContent = arabic
      ? 'اختر جدول Excel المرفوع أو نموذج D365، ثم امسح رمزًا أو أكثر. تُضاف النتائج إلى تصفية الجدول.'
      : 'Select the uploaded Excel table or a D365 model, then scan one or more codes. Results are added to the table filter.';
    dom.scanOpen.textContent = arabic ? 'مسح رمز' : 'Scan a code';
    dom.scanStart.textContent = arabic ? 'تشغيل الكاميرا' : 'Start camera';
    dom.scanStatus.textContent = arabic
      ? 'يتطلب الوصول إلى الكاميرا اتصال HTTPS على هاتفك.'
      : 'Camera access requires HTTPS on your phone.';
    if (typeof dom.scannerDialog.showModal === 'function') dom.scannerDialog.showModal();
    else dom.scannerDialog.setAttribute('open', '');
  }

  async function startScanner() {
    const selectedId = dom.scanModel.value;
    const isUploadedSheet = selectedId === UPLOAD_SCAN_MODEL_ID;
    const selected = moduleDefinition(selectedId);
    if (!isUploadedSheet && (!selected || !Array.isArray(selected.scanFields) || selected.scanFields.length === 0)) {
      dom.scanStatus.textContent = state.lang === 'ar' ? 'لا يحتوي هذا النموذج على حقول رمز قابلة للبحث.' : 'This model has no searchable code fields.';
      return;
    }
    if (isUploadedSheet && !state.spreadsheet.table) {
      dom.scanStatus.textContent = t('spreadsheet_no_table');
      return;
    }
    if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      dom.scanStatus.textContent = state.lang === 'ar'
        ? 'افتح عنوان HTTPS الخاص بالمشروع على هاتفك للسماح بالكاميرا.'
        : 'Open the project’s HTTPS address on your phone to enable the camera.';
      return;
    }
    if (!window.ZXingBrowser || !window.ZXingBrowser.BrowserMultiFormatReader) {
      dom.scanStatus.textContent = state.lang === 'ar' ? 'مكتبة قارئ الرموز غير متاحة.' : 'The barcode reader is unavailable.';
      return;
    }
    stopScanner();
    const generation = state.scannerGeneration;
    dom.scanStart.disabled = true;
    dom.scanStatus.textContent = state.lang === 'ar' ? 'وجّه الكاميرا نحو الرمز…' : 'Point the camera at the code…';
    try {
      const reader = new window.ZXingBrowser.BrowserMultiFormatReader();
      const controls = await reader.decodeFromVideoDevice(undefined, dom.scanVideo, (result) => {
        if (generation !== state.scannerGeneration) return;
        if (!result) return;
        const scanned = result.getText().trim().slice(0, 120);
        if (!scanned) return;
        stopScanner();
        if (dom.scannerDialog.open) dom.scannerDialog.close();
        if (isUploadedSheet) applySpreadsheetScan(scanned);
        else void openScannedModule(selectedId, scanned);
      });
      if (generation !== state.scannerGeneration) controls.stop();
      else state.scannerControls = controls;
    } catch (error) {
      dom.scanStart.disabled = false;
      dom.scanStatus.textContent = error && error.name === 'NotAllowedError'
        ? (state.lang === 'ar' ? 'تم رفض إذن الكاميرا. اسمح به من إعدادات المتصفح.' : 'Camera permission was denied. Allow it in your browser settings.')
        : (state.lang === 'ar' ? 'تعذر بدء الكاميرا. تحقق من الاتصال وإذن الكاميرا.' : 'Could not start the camera. Check the connection and camera permission.');
    }
  }

  function deviceSessionStatus(status) {
    const labels = state.lang === 'ar'
      ? { waiting: 'بانتظار الهاتف', connected: 'الهاتف متصل', scanning: 'يتم استقبال الرموز', disconnected: 'انقطع اتصال الهاتف', expired: 'انتهت الجلسة', cancelled: 'أُلغيت الجلسة' }
      : { waiting: 'Waiting for Phone B', connected: 'Phone B connected', scanning: 'Receiving scans from Phone B', disconnected: 'Phone B disconnected', expired: 'Session expired', cancelled: 'Session cancelled' };
    return labels[status] || status;
  }

  function updateDeviceCountdown() {
    const connection = state.deviceConnection;
    if (!connection) return;
    const left = Math.max(0, Date.parse(connection.session.expiresAt) - Date.now());
    const minutes = Math.floor(left / 60_000);
    const seconds = Math.floor((left % 60_000) / 1_000);
    dom.deviceCountdown.textContent = state.lang === 'ar'
      ? `ينتهي خلال ${minutes}:${String(seconds).padStart(2, '0')}`
      : `Expires in ${minutes}:${String(seconds).padStart(2, '0')}`;
    if (left === 0 && connection.session.status !== 'expired') {
      connection.session.status = 'expired';
      dom.deviceStatus.textContent = deviceSessionStatus('expired');
      dom.deviceStatus.dataset.status = 'expired';
      state.deviceConnectionEvents?.close();
    }
  }

  function renderDeviceConnection(connection) {
    if (!connection) {
      dom.devicePairingPanel.hidden = true;
      dom.deviceManualLink.hidden = true;
      dom.deviceCancel.hidden = true;
      dom.deviceLatest.hidden = true;
      dom.deviceStart.hidden = false;
      return;
    }
    dom.deviceQr.src = connection.qrCode;
    dom.devicePairingPanel.hidden = false;
    dom.deviceManualLink.hidden = false;
    dom.devicePairingUrl.value = connection.pairingUrl;
    dom.deviceStatus.textContent = deviceSessionStatus(connection.session.status);
    dom.deviceStatus.dataset.status = connection.session.status;
    dom.deviceLabel.textContent = connection.session.deviceLabel || '';
    dom.deviceCancel.hidden = ['expired', 'cancelled'].includes(connection.session.status);
    dom.deviceStart.textContent = state.lang === 'ar' ? 'إنشاء رمز اقتران جديد' : 'Regenerate pairing QR';
    dom.deviceStart.disabled = false;
    if (connection.lastScan) {
      dom.deviceLatest.hidden = false;
      dom.deviceResult.textContent = connection.lastScan.payload;
    }
    if (state.deviceCountdownTimer) clearInterval(state.deviceCountdownTimer);
    updateDeviceCountdown();
    state.deviceCountdownTimer = setInterval(updateDeviceCountdown, 1_000);
  }

  async function openDeviceConnection() {
    if (!state.dashboard.modules) await loadDashboard();
    const modules = state.dashboard.modules?.modules;
    const scannable = Array.isArray(modules) ? modules.filter((module) => Array.isArray(module.scanFields) && module.scanFields.length) : [];
    dom.deviceModel.replaceChildren();
    if (state.spreadsheet.table) {
      const option = document.createElement('option');
      option.value = UPLOAD_SCAN_MODEL_ID;
      option.textContent = t('spreadsheet_scan_target');
      dom.deviceModel.append(option);
    }
    for (const module of scannable) {
      const option = document.createElement('option');
      option.value = module.id;
      option.textContent = localizedText(module.title) || module.id;
      dom.deviceModel.append(option);
    }
    if (state.view === 'spreadsheet' && state.spreadsheet.table) dom.deviceModel.value = UPLOAD_SCAN_MODEL_ID;
    else if (scannable.some((module) => module.id === state.activeModule)) dom.deviceModel.value = state.activeModule;
    const ar = state.lang === 'ar';
    $('device-dialog-title').textContent = ar ? 'توصيل الهاتف' : 'Connect a phone';
    $('device-dialog-subtitle').textContent = ar ? 'الهاتف A يوفّر نقطة الاتصال. صِل الكمبيوتر والهاتف B بها، ثم امسح رمز الاقتران بالهاتف B.' : 'Phone A provides the hotspot. Connect the laptop and Phone B to it, then scan this pairing QR with Phone B.';
    $('device-model-label').textContent = ar ? 'الجدول أو نموذج D365 للرموز الممسوحة' : 'Table or D365 model for scanned codes';
    $('device-link-label').textContent = ar ? 'أو افتح رابط الاقتران على الهاتف' : 'Or open this pairing link on the phone';
    $('device-copy-link').textContent = ar ? 'نسخ الرابط' : 'Copy link';
    dom.deviceInstructions.textContent = ar
      ? 'الهاتف A يوفّر نقطة الاتصال فقط. صِل الكمبيوتر والهاتف B بالشبكة نفسها. امسح الهاتف B رمز الاقتران، واسمح بالكاميرا، وستصل النتائج إلى الكمبيوتر مباشرة.'
      : 'Phone A only provides the hotspot. Connect the laptop and Phone B to the same network. Scan this pairing QR with Phone B and allow camera access; results arrive here in real time.';
    dom.dashboardConnectPhone.textContent = t('connect_phone');
    if (state.deviceConnection) renderDeviceConnection(state.deviceConnection);
    if (typeof dom.deviceDialog.showModal === 'function' && !dom.deviceDialog.open) dom.deviceDialog.showModal();
  }

  function listenForDeviceEvents(sessionId) {
    if (state.deviceReconnectTimer) clearTimeout(state.deviceReconnectTimer);
    state.deviceReconnectTimer = null;
    state.deviceConnectionEvents?.close();
    if (!state.deviceConnection || state.deviceConnection.session.id !== sessionId) return;
    if (['expired', 'cancelled'].includes(state.deviceConnection.session.status)) return;
    const scheme = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = new WebSocket(`${scheme}//${location.host}/api/device-connections/sessions/${encodeURIComponent(sessionId)}/socket`);
    state.deviceConnectionEvents = socket;
    let eventProcessing = Promise.resolve();
    socket.addEventListener('open', () => { state.deviceReconnectDelay = 500; });
    socket.addEventListener('message', (event) => {
      eventProcessing = eventProcessing.then(async () => {
      let data;
      try { data = JSON.parse(event.data); } catch { return; }
      if (!state.deviceConnection || state.deviceConnection.session.id !== sessionId) return;
      if (['status', 'paired', 'disconnected', 'expired', 'cancelled'].includes(data.type)) {
        state.deviceConnection.session = { ...state.deviceConnection.session, ...data };
        dom.deviceStatus.textContent = deviceSessionStatus(state.deviceConnection.session.status);
        dom.deviceStatus.dataset.status = state.deviceConnection.session.status;
        dom.deviceLabel.textContent = data.deviceLabel || state.deviceConnection.session.deviceLabel || '';
        dom.deviceCancel.hidden = ['expired', 'cancelled'].includes(state.deviceConnection.session.status);
        if (data.type === 'paired') toast(state.lang === 'ar' ? 'تم توصيل الهاتف B.' : 'Phone B connected.');
        if (data.type === 'expired' || data.type === 'cancelled') {
          toast(deviceSessionStatus(data.type), data.type === 'expired');
          socket.close();
        }
        if (Number.isSafeInteger(data.eventId) && socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'ack', eventId: data.eventId }));
        return;
      }
      if (data.type === 'scan' && typeof data.payload === 'string') {
        state.deviceConnection.lastScan = data;
        state.deviceConnection.session.status = 'scanning';
        renderDeviceConnection(state.deviceConnection);
        try {
          if (data.modelId === UPLOAD_SCAN_MODEL_ID) applySpreadsheetScan(data.payload);
          else await openScannedModule(data.modelId, data.payload);
        } catch (error) { toast(error.message || t('request_failed'), true); return; }
        if (dom.deviceDialog.open) dom.deviceDialog.close();
        toast(state.lang === 'ar' ? 'وصل رمز QR من الهاتف B.' : 'QR result received from Phone B.');
        if (Number.isSafeInteger(data.eventId) && socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'ack', eventId: data.eventId }));
      }
      }).catch((error) => toast(error.message || t('request_failed'), true));
    });
    socket.addEventListener('close', (event) => {
      if (state.deviceConnectionEvents !== socket || !state.deviceConnection || state.deviceConnection.session.id !== sessionId) return;
      if (['expired', 'cancelled'].includes(state.deviceConnection.session.status)) return;
      if (event.code === 4401 || event.code === 4404) {
        dom.deviceStatus.textContent = event.code === 4401 ? 'Sign in again to reconnect.' : 'Pairing session is unavailable.';
        return;
      }
      dom.deviceStatus.textContent = state.lang === 'ar' ? 'جارٍ إعادة الاتصال…' : 'Reconnecting to Phone B…';
      state.deviceReconnectTimer = setTimeout(() => {
        state.deviceReconnectTimer = null;
        listenForDeviceEvents(sessionId);
      }, state.deviceReconnectDelay);
      state.deviceReconnectDelay = Math.min(8_000, state.deviceReconnectDelay * 2);
    });
  }
  async function startDeviceConnection() {
    const modelId = dom.deviceModel.value;
    if (!modelId) {
      toast(state.lang === 'ar' ? 'لا توجد جداول أو نماذج تدعم مسح الرموز.' : 'No scannable tables or D365 models are available.', true);
      return;
    }
    if (modelId === UPLOAD_SCAN_MODEL_ID && !state.spreadsheet.table) {
      toast(t('spreadsheet_no_table'), true);
      return;
    }
    dom.deviceStart.disabled = true;
    try {
      if (state.deviceReconnectTimer) clearTimeout(state.deviceReconnectTimer);
      state.deviceReconnectTimer = null;
      if (state.deviceConnection && !['expired', 'cancelled'].includes(state.deviceConnection.session.status)) {
        await api(`/api/device-connections/sessions/${encodeURIComponent(state.deviceConnection.session.id)}`, { method: 'DELETE' });
        state.deviceConnection.session.status = 'cancelled';
        state.deviceConnectionEvents?.close();
        state.deviceConnectionEvents = null;
      }
      const result = await api('/api/device-connections/sessions', { method: 'POST', body: { modelId, theme: state.theme } });
      state.deviceConnection = result;
      state.deviceReconnectDelay = 500;
      renderDeviceConnection(result);
      listenForDeviceEvents(result.session.id);
    } catch (error) {
      toast(error.message || t('request_failed'), true);
    } finally {
      dom.deviceStart.disabled = false;
    }
  }

  async function cancelDeviceConnection() {
    if (!state.deviceConnection) return;
    const sessionId = state.deviceConnection.session.id;
    if (state.deviceReconnectTimer) clearTimeout(state.deviceReconnectTimer);
    state.deviceReconnectTimer = null;
    state.deviceConnection.session.status = 'cancelled';
    state.deviceConnectionEvents?.close();
    state.deviceConnectionEvents = null;
    if (state.deviceCountdownTimer) clearInterval(state.deviceCountdownTimer);
    try { await api(`/api/device-connections/sessions/${encodeURIComponent(sessionId)}`, { method: 'DELETE' }); }
    catch (error) { if (error.status !== 404) toast(error.message, true); }
    state.deviceConnection = null;
    renderDeviceConnection(null);
    if (dom.deviceDialog.open) dom.deviceDialog.close();
  }

  function renderSuggestions() {
    dom.suggestions.replaceChildren();
    for (const suggestion of SUGGESTIONS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'suggestion';
      const iconSpan = document.createElement('span');
      iconSpan.className = 'suggestion-icon';
      iconSpan.setAttribute('aria-hidden', 'true');
      iconSpan.textContent = suggestion.icon;
      const text = document.createElement('span');
      text.className = 'suggestion-text';
      const title = document.createElement('strong');
      title.textContent = t(`suggestion_${suggestion.key}_title`);
      const description = document.createElement('span');
      description.textContent = t(`suggestion_${suggestion.key}_desc`);
      text.append(title, description);
      button.append(iconSpan, text);
      button.addEventListener('click', () => {
        if (state.sending) {
          toast(t('wait'));
          return;
        }
        const prompt = t(`suggestion_${suggestion.key}_prompt`);
        dom.input.value = prompt;
        updateComposer();
        void sendMessage(prompt);
      });
      dom.suggestions.append(button);
    }
  }

  function formatRelative(iso) {
    const timestamp = Date.parse(iso);
    if (!Number.isFinite(timestamp)) return '';
    const diffSeconds = Math.round((timestamp - Date.now()) / 1000);
    const locale = state.lang === 'ar' ? 'ar' : 'en';
    try {
      const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
      const absolute = Math.abs(diffSeconds);
      if (absolute < 60) return formatter.format(diffSeconds, 'second');
      if (absolute < 3600) return formatter.format(Math.round(diffSeconds / 60), 'minute');
      if (absolute < 86400) return formatter.format(Math.round(diffSeconds / 3600), 'hour');
      if (absolute < 604800) return formatter.format(Math.round(diffSeconds / 86400), 'day');
    } catch {
      // fall through
    }
    return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(timestamp));
  }

  function formatDateTime(iso) {
    const timestamp = Date.parse(iso);
    if (!Number.isFinite(timestamp)) return '';
    try {
      return new Intl.DateTimeFormat(state.lang === 'ar' ? 'ar' : 'en', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(timestamp));
    } catch {
      return iso;
    }
  }

  function numberFormat(value) {
    const number = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(number)) return String(value);
    try {
      return new Intl.NumberFormat(state.lang === 'ar' ? 'ar-EG' : 'en-US', {
        maximumFractionDigits: 6,
      }).format(number);
    } catch {
      return String(number);
    }
  }

  function formatCell(value, type) {
    if (value === null || value === undefined) return '—';
    if (typeof value === 'boolean') return value ? t('yes') : t('no');
    if (typeof value === 'number' || type === 'number') return numberFormat(value);
    return String(value);
  }

  function toast(message, isError) {
    if (state.toastTimer) clearTimeout(state.toastTimer);
    dom.toast.textContent = message;
    dom.toast.className = `toast${isError ? ' error' : ''}`;
    dom.toast.hidden = false;
    state.toastTimer = setTimeout(() => {
      dom.toast.hidden = true;
      state.toastTimer = null;
    }, 4_800);
  }

  function apiHeaders(extra) {
    return Object.assign({ Accept: 'application/json', 'X-Data-Source': state.dataSource.mode }, extra || {});
  }

  function renderDataSource() {
    if (!dom.dataSourceToggle) return;
    dom.dataSourceToggle.checked = state.dataSource.mode === 'staging';
    dom.dataSourceToggle.disabled = state.dataSource.switching || !state.dataSource.stagingAvailable;
    if (dom.dataSourceStatus) {
      dom.dataSourceStatus.textContent = state.dataSource.switching
        ? t('data_source_switching')
        : (!state.dataSource.stagingAvailable ? t('data_source_unavailable') : '');
    }
    dom.dataSourceToggle.setAttribute('aria-checked', String(dom.dataSourceToggle.checked));
  }

  async function loadDataSource() {
    try {
      const status = await api('/api/data-source');
      state.dataSource.mode = status.mode;
      state.dataSource.stagingAvailable = Boolean(status.staging && status.staging.available);
      localStorage.setItem('d365.dataSource', state.dataSource.mode);
    } catch (error) {
      state.dataSource.stagingAvailable = false;
      toast(error && error.message ? error.message : t('request_failed'), true);
    }
    renderDataSource();
  }

  async function changeDataSource(mode) {
    if (state.dataSource.switching || mode === state.dataSource.mode) return;
    const previous = state.dataSource.mode;
    state.dataSource.switching = true;
    renderDataSource();
    try {
      const status = await api('/api/data-source', { method: 'POST', body: { mode } });
      state.dataSource.mode = status.mode;
      state.dataSource.stagingAvailable = Boolean(status.staging && status.staging.available);
      localStorage.setItem('d365.dataSource', state.dataSource.mode);
      state.dashboard = { overview: null, analysis: null, modules: null, financialLeakage: null, financialLeakageError: null, loading: false, loaded: false, error: null, refreshedAt: null };
      await loadDashboard({ force: true });
      toast(t('data_source_switched'));
    } catch (error) {
      state.dataSource.mode = previous;
      localStorage.setItem('d365.dataSource', previous);
      toast(error && error.message ? error.message : t('request_failed'), true);
    } finally {
      state.dataSource.switching = false;
      renderDataSource();
    }
  }

  async function redirectFromStaticPreview() {
    const hostname = window.location.hostname.toLowerCase();
    const isLoopback = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
    if (!isLoopback || window.location.port === '3000') return false;

    try {
      const response = await fetch('/api/health', {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });
      if (response.ok && response.headers.get('content-type')?.includes('application/json')) {
        return false;
      }
    } catch {
      // Static preview servers may not implement API routes at all.
    }

    const backendUrl = new URL(window.location.href);
    backendUrl.hostname = '127.0.0.1';
    backendUrl.port = '3000';
    backendUrl.pathname = '/';
    backendUrl.search = '';
    backendUrl.hash = '';
    window.location.replace(backendUrl.toString());
    return true;
  }

  async function api(path, options) {
    const settings = options || {};
    const headers = apiHeaders();
    const hasBody = settings.body !== undefined && settings.body !== null;
    if (hasBody) headers['Content-Type'] = 'application/json';
    let response;
    try {
      response = await fetch(path, {
        method: settings.method || 'GET',
        headers,
        ...(hasBody ? { body: typeof settings.body === 'string' ? settings.body : JSON.stringify(settings.body) } : {}),
      });
    } catch {
      throw new ApiError(t('network_error'), 0, 'NETWORK');
    }

    const text = await response.text();
    let payload = null;
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = null;
      }
    }

    if (!response.ok) {
      const error = (payload && payload.error) || {};
      if (response.status === 401 && path !== '/api/auth/me') redirectToLogin();
      throw new ApiError(
        error.message || t('request_failed'),
        response.status,
        error.code || 'HTTP_ERROR',
        error.retryAfterSeconds,
      );
    }
    return payload;
  }

  /** POSTs JSON and returns a binary response without consuming it as text. */
  async function postBinary(path, body) {
    let response;
    try {
      response = await fetch(path, {
        method: 'POST',
        headers: apiHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(body),
      });
    } catch {
      throw new ApiError(t('network_error'), 0, 'NETWORK');
    }

    if (!response.ok) {
      let payload = null;
      try {
        payload = JSON.parse(await response.text());
      } catch {
        // Keep the generic error below when the body is not JSON.
      }
      const error = (payload && payload.error) || {};
      if (response.status === 401 && path !== '/api/auth/me') redirectToLogin();
      throw new ApiError(
        error.message || t('request_failed'),
        response.status,
        error.code || 'HTTP_ERROR',
        error.retryAfterSeconds,
      );
    }

    const disposition = response.headers.get('content-disposition') || '';
    const nameMatch = /filename\s*=\s*"([^"]+)"/i.exec(disposition)
      || /filename\s*=\s*([^;]+)/i.exec(disposition);
    const filename = nameMatch
      ? nameMatch[1].trim()
      : `${state.activeModule || 'records'}-records.xlsx`;
    return { blob: await response.blob(), filename };
  }

  function saveBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.hidden = true;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  function updateDashboardStatus() {
    const setStatus = (label, dot, message, level) => {
      if (!label || !dot) return;
      label.textContent = message;
      dot.classList.remove('ok', 'warn', 'error');
      if (level) dot.classList.add(level);
    };
    const health = state.health;

    if (!health) {
      setStatus(dom.erpStatus, dom.erpStatusDot, t('status_checking'), '');
      setStatus(dom.aiStatus, dom.aiStatusDot, t('status_checking'), '');
      setStatus(dom.catalogStatus, dom.catalogStatusDot, t('status_checking'), '');
      return;
    }

    const d365Ready = Boolean(health.d365 && health.d365.configured);
    setStatus(
      dom.erpStatus,
      dom.erpStatusDot,
      d365Ready ? t('status_configured') : t('status_setup'),
      d365Ready ? 'ok' : 'error',
    );

    const ai = health.ai;
    const aiAvailable = Boolean(ai && ai.configured && ai.available);
    setStatus(
      dom.aiStatus,
      dom.aiStatusDot,
      aiAvailable ? t('status_ready') : ai && ai.configured ? t('status_unavailable') : t('status_setup'),
      aiAvailable ? 'ok' : 'error',
    );

    const metadata = health.metadata;
    if (metadata && metadata.loaded) {
      const count = metadata.queryableEntityCount ?? metadata.entityCount ?? 0;
      const formattedCount = new Intl.NumberFormat(state.lang === 'ar' ? 'ar' : 'en').format(count);
      setStatus(
        dom.catalogStatus,
        dom.catalogStatusDot,
        t('catalog_entities', { n: formattedCount }),
        metadata.stale ? 'warn' : 'ok',
      );
    } else {
      setStatus(dom.catalogStatus, dom.catalogStatusDot, t('status_unavailable'), 'error');
    }
  }

  function updateMetaPill(metadata) {
    updateDashboardStatus();
    dom.metadataPill.classList.remove('ok', 'warn', 'error');
    if (metadata && metadata.loaded) {
      const status = metadata.stale ? 'warn' : 'ok';
      dom.metadataPill.classList.add(status);
      dom.metadataText.textContent = metadata.stale
        ? t('metadata_stale')
        : t('metadata_ready', { n: metadata.queryableEntityCount ?? metadata.entityCount ?? 0 });
      dom.metadataPill.title = metadata.fetchedAt
        ? `${formatDateTime(metadata.fetchedAt)}${metadata.stale ? ' · stale' : ''}`
        : '';
      dom.connectionIndicator.classList.remove('ok', 'warn', 'error');
      dom.connectionIndicator.classList.add(status);
      return;
    }
    if (state.health && state.health.d365 && state.health.d365.configured === false) {
      dom.metadataPill.classList.add('error');
      dom.metadataText.textContent = t('d365_not_configured');
    } else {
      dom.metadataPill.classList.add('warn');
      dom.metadataText.textContent = t('metadata_loading');
    }
    dom.metadataPill.title =
      state.health && Array.isArray(state.health.warnings) ? state.health.warnings.join(' ') : '';
    dom.connectionIndicator.classList.remove('ok', 'warn', 'error');
    dom.connectionIndicator.classList.add(
      dom.metadataPill.classList.contains('error') ? 'error' : 'warn',
    );
  }

  function renderConversations() {
    dom.conversations.replaceChildren();
    if (state.conversations.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'empty-history';
      empty.textContent = t('no_conversations');
      dom.conversations.append(empty);
      return;
    }

    for (const conversation of state.conversations) {
      const row = document.createElement('div');
      row.className = 'conv-row';
      if (state.current && state.current.id === conversation.id) row.classList.add('active');

      const main = document.createElement('button');
      main.type = 'button';
      main.className = 'conv-main';
      main.title = formatDateTime(conversation.updatedAt);
      const title = document.createElement('span');
      title.className = 'conv-title';
      title.textContent = conversation.title || t('new_chat');
      const preview = document.createElement('span');
      preview.className = 'conv-preview';
      preview.textContent = conversation.preview || formatRelative(conversation.updatedAt);
      main.append(title, preview);
      main.addEventListener('click', () => {
        void loadConversation(conversation.id);
      });

      const actions = document.createElement('div');
      actions.className = 'conv-actions';
      const rename = document.createElement('button');
      rename.type = 'button';
      rename.className = 'icon-btn';
      rename.setAttribute('aria-label', t('rename'));
      rename.title = t('rename');
      rename.append(icon('pencil', 14));
      rename.addEventListener('click', (event) => {
        event.stopPropagation();
        void renameConversation(conversation);
      });
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'icon-btn';
      remove.setAttribute('aria-label', t('delete'));
      remove.title = t('delete');
      remove.append(icon('trash', 14));
      remove.addEventListener('click', (event) => {
        event.stopPropagation();
        void deleteConversation(conversation);
      });
      actions.append(rename, remove);
      row.append(main, actions);
      dom.conversations.append(row);
    }
  }

  async function refreshConversations(showToast) {
    try {
      const data = await api('/api/conversations');
      state.conversations = Array.isArray(data && data.conversations) ? data.conversations : [];
      state.conversationsLoaded = true;
      renderConversations();
      if (showToast) toast(t('conversations_refreshed'));
    } catch (error) {
      toast(error.message, true);
    }
  }

  async function loadConversation(id, options) {
    if (state.sending) {
      toast(t('wait'));
      return;
    }
    setView('chat', { silent: true, skipFocus: true });
    try {
      const data = await api(`/api/conversations/${encodeURIComponent(id)}`);
      state.current = data.conversation;
      renderConversation(state.current);
      renderConversations();
      closeSidebar();
    } catch (error) {
      if (error.status === 404) {
        toast(error.message, true);
        await refreshConversations(false);
      } else {
        toast(error.message, true);
      }
      if (!options || !options.silent) setEmptyVisible(!state.current || state.current.messages.length === 0);
    }
  }

  function newChat() {
    if (state.sending) {
      toast(t('wait'));
      return;
    }
    setView('chat', { silent: true, skipFocus: true });
    state.current = null;
    state.pendingAttachments = [];
    renderPendingAttachments();
    dom.messages.replaceChildren();
    setEmptyVisible(true);
    updateTitle();
    renderConversations();
    updateComposer();
    closeSidebar();
    dom.input.focus();
  }

  function renderConversation(conversation) {
    dom.messages.replaceChildren();
    if (!conversation || conversation.messages.length === 0) {
      setEmptyVisible(true);
      updateTitle();
      return;
    }
    setEmptyVisible(false);
    for (const message of conversation.messages) {
      dom.messages.append(renderMessage(message));
    }
    updateTitle();
    scrollToBottom(true);
  }

  function renderMessageImages(images) {
    const gallery = document.createElement('div');
    gallery.className = 'message-images';
    for (const image of images) {
      if (!image || typeof image.url !== 'string') continue;
      const thumbnail = document.createElement('img');
      thumbnail.src = image.url;
      thumbnail.alt = image.name || t('attach_image');
      thumbnail.loading = 'lazy';
      gallery.append(thumbnail);
    }
    return gallery;
  }

  function renderMessageFiles(files) {
    const list = document.createElement('div');
    list.className = 'message-files';
    for (const file of files) {
      if (!file || typeof file.name !== 'string') continue;
      const chip = document.createElement('span');
      chip.className = 'message-file';
      const icon = document.createElement('span');
      icon.className = 'file-preview-icon';
      icon.textContent = '▦';
      icon.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      label.textContent = file.name;
      chip.append(icon, label);
      if (file.truncated) {
        const note = document.createElement('small');
        note.textContent = t('excel_truncated');
        chip.append(note);
      }
      list.append(chip);
    }
    return list;
  }

  function renderMessage(message, options) {
    const article = document.createElement('article');
    article.className = `message ${message.role}`;
    if (options && options.error) article.classList.add('message-error');
    if (message.id) article.dataset.messageId = message.id;

    if (message.role === 'assistant') {
      const avatar = document.createElement('div');
      avatar.className = 'message-avatar';
      avatar.setAttribute('aria-hidden', 'true');
      avatar.innerHTML = ICONS.assistant;
      article.append(avatar);
    }

    const body = document.createElement('div');
    body.className = 'message-body';

    if (options && options.error) {
      const errorText = document.createElement('div');
      errorText.className = 'plain-text';
      errorText.textContent = options.error;
      body.append(errorText);
    } else if (message.role === 'user') {
      if (message.images && message.images.length > 0) {
        body.append(renderMessageImages(message.images));
      }
      if (message.files && message.files.length > 0) {
        body.append(renderMessageFiles(message.files));
      }
      const text = document.createElement('div');
      text.className = 'plain-text';
      text.dir = 'auto';
      text.textContent = message.content;
      body.append(text);
    } else {
      const prose = document.createElement('div');
      prose.className = 'prose';
      prose.dir = 'auto';
      prose.innerHTML = renderMarkdown(message.content || '…');
      body.append(prose);
    }

    if (message.attachments && message.attachments.length > 0) {
      const attachments = document.createElement('div');
      attachments.className = 'attachments';
      for (const attachment of message.attachments) {
        attachments.append(renderAttachment(attachment));
      }
      body.append(attachments);
    }

    if (message.sources && message.sources.length > 0) {
      body.append(renderSources(message.sources));
    }

    if (message.role === 'assistant' && message.meta) {
      body.append(renderMessageMeta(message.meta));
    }

    if (options && options.failed) {
      const failed = document.createElement('div');
      failed.className = 'message-meta';
      const label = document.createElement('span');
      label.className = 'message-failed';
      label.textContent = t('failed_answer');
      failed.append(label);
      body.append(failed);
    }

    article.append(body);
    return article;
  }

  function renderMessageMeta(meta) {
    const wrapper = document.createElement('div');
    wrapper.className = 'message-meta';
    if (meta.model) {
      const model = document.createElement('span');
      model.textContent = meta.model;
      wrapper.append(model);
    }
    if (typeof meta.durationMs === 'number') {
      const duration = document.createElement('span');
      duration.textContent = t('meta_duration', { s: (meta.durationMs / 1000).toFixed(1) });
      wrapper.append(duration);
    }
    if (Array.isArray(meta.toolsUsed) && meta.toolsUsed.length > 0) {
      const tools = document.createElement('span');
      tools.textContent = t('meta_tools', { tools: meta.toolsUsed.join(', ') });
      wrapper.append(tools);
    }
    if (meta.usage && typeof meta.usage.totalTokens === 'number') {
      const tokens = document.createElement('span');
      tokens.textContent = t('meta_tokens', { n: numberFormat(meta.usage.totalTokens) });
      wrapper.append(tokens);
    }
    if (meta.complete === false) {
      const badge = document.createElement('span');
      badge.className = 'badge partial';
      badge.textContent = t('partial_data');
      wrapper.append(badge);
    }
    return wrapper;
  }

  function renderAttachment(attachment) {
    const card = document.createElement('section');
    card.className = 'attachment-card';

    const head = document.createElement('div');
    head.className = 'attachment-head';
    const title = document.createElement('span');
    title.className = 'attachment-title';
    title.textContent = attachment.title || attachment.type;
    head.append(title);
    if (attachment.subtitle) {
      const subtitle = document.createElement('span');
      subtitle.className = 'attachment-subtitle';
      subtitle.textContent = attachment.subtitle;
      head.append(subtitle);
    }
    card.append(head);

    const body = document.createElement('div');
    body.className = 'attachment-body';

    if (attachment.type === 'table') {
      const columns =
        Array.isArray(attachment.columns) && attachment.columns.length > 0
          ? attachment.columns
          : Object.keys((attachment.rows && attachment.rows[0]) || {}).map((key) => ({ key, label: key }));
      const rows = Array.isArray(attachment.rows) ? attachment.rows : [];
      const wrap = document.createElement('div');
      wrap.className = 'data-table-wrap';
      const table = document.createElement('table');
      table.className = 'data-table';
      const thead = document.createElement('thead');
      const headRow = document.createElement('tr');
      for (const column of columns) {
        const th = document.createElement('th');
        th.textContent = column.label || column.key;
        headRow.append(th);
      }
      thead.append(headRow);
      const tbody = document.createElement('tbody');
      table.append(thead, tbody);
      wrap.append(table);
      body.append(wrap);

      const initial = 50;
      let rendered = 0;
      function appendRows(limit) {
        const slice = rows.slice(rendered, limit);
        for (const row of slice) {
          const tr = document.createElement('tr');
          for (const column of columns) {
            const td = document.createElement('td');
            const value = row ? row[column.key] : null;
            td.textContent = formatCell(value, column.type);
            if (column.type === 'number') td.className = 'num';
            tr.append(td);
          }
          tbody.append(tr);
        }
        rendered += slice.length;
      }
      appendRows(initial);

      if (rows.length > initial) {
        const more = document.createElement('button');
        more.type = 'button';
        more.className = 'more-btn';
        more.textContent = t('show_all', { n: rows.length });
        more.addEventListener('click', () => {
          appendRows(rows.length);
          more.remove();
        });
        body.append(more);
      }
      if (attachment.truncated || (typeof attachment.totalRows === 'number' && attachment.totalRows > rows.length)) {
        const note = document.createElement('p');
        note.className = 'attachment-note';
        note.textContent = t('truncated_rows', {
          shown: rows.length,
          total: attachment.totalRows ?? rows.length,
        });
        body.append(note);
      }
    } else if (attachment.type === 'chart') {
      body.append(renderChart(attachment));
    } else if (attachment.type === 'metric') {
      const grid = document.createElement('div');
      grid.className = 'metric-grid';
      for (const item of attachment.items || []) {
        const cell = document.createElement('div');
        cell.className = 'metric-item';
        const label = document.createElement('span');
        label.className = 'metric-label';
        label.textContent = item.label;
        const value = document.createElement('span');
        value.className = 'metric-value';
        value.textContent = item.value;
        cell.append(label, value);
        if (item.hint) {
          const hint = document.createElement('span');
          hint.className = 'metric-hint';
          hint.textContent = item.hint;
          cell.append(hint);
        }
        grid.append(cell);
      }
      body.append(grid);
    }

    card.append(body);
    return card;
  }

  function truncateLabel(value, max) {
    const text = String(value ?? '');
    return text.length > max ? `${text.slice(0, max - 1)}…` : text;
  }

  function renderChart(attachment) {
    const labels = Array.isArray(attachment.labels) ? attachment.labels : [];
    const values = Array.isArray(attachment.values) ? attachment.values : [];
    const entries = [];
    for (let index = 0; index < Math.min(labels.length, values.length, 12); index += 1) {
      const value = Number(values[index]);
      if (Number.isFinite(value)) entries.push({ label: String(labels[index] ?? ''), value });
    }

    if (entries.length === 0) {
      const note = document.createElement('p');
      note.className = 'attachment-note';
      note.textContent = '—';
      return note;
    }

    const ns = 'http://www.w3.org/2000/svg';
    const width = 720;
    const rowHeight = 34;
    const top = 10;
    const labelWidth = 220;
    const valueWidth = 74;
    const plotWidth = width - labelWidth - valueWidth - 16;
    const height = top * 2 + entries.length * rowHeight;
    const min = Math.min(0, ...entries.map((entry) => entry.value));
    const max = Math.max(0, ...entries.map((entry) => entry.value));
    const span = max - min || 1;
    const x = (value) => 8 + labelWidth + ((value - min) / span) * plotWidth;
    const baseline = x(0);

    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('class', 'chart-svg');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', attachment.title || 'Chart');

    const axis = document.createElementNS(ns, 'line');
    axis.setAttribute('x1', String(baseline));
    axis.setAttribute('x2', String(baseline));
    axis.setAttribute('y1', String(top));
    axis.setAttribute('y2', String(height - top));
    axis.setAttribute('class', 'chart-axis');
    svg.append(axis);

    entries.forEach((entry, index) => {
      const y = top + index * rowHeight;
      const valueX = x(entry.value);
      const bar = document.createElementNS(ns, 'rect');
      bar.setAttribute('x', String(Math.min(valueX, baseline)));
      bar.setAttribute('y', String(y + 5));
      bar.setAttribute('width', String(Math.max(0.8, Math.abs(valueX - baseline))));
      bar.setAttribute('height', '18');
      bar.setAttribute('class', `chart-bar${entry.value < 0 ? ' negative' : ''}`);
      const barTitle = document.createElementNS(ns, 'title');
      barTitle.textContent = `${entry.label}: ${numberFormat(entry.value)}`;
      bar.append(barTitle);
      svg.append(bar);

      const label = document.createElementNS(ns, 'text');
      label.setAttribute('x', String(labelWidth));
      label.setAttribute('y', String(y + 18));
      label.setAttribute('text-anchor', 'end');
      label.setAttribute('class', 'chart-label');
      label.textContent = truncateLabel(entry.label, 30);
      const labelTitle = document.createElementNS(ns, 'title');
      labelTitle.textContent = entry.label;
      label.append(labelTitle);
      svg.append(label);

      const value = document.createElementNS(ns, 'text');
      const positive = entry.value >= 0;
      value.setAttribute('x', String(positive ? valueX + 6 : valueX - 6));
      value.setAttribute('y', String(y + 18));
      value.setAttribute('text-anchor', positive ? 'start' : 'end');
      value.setAttribute('class', 'chart-value');
      value.textContent = numberFormat(entry.value);
      svg.append(value);
    });

    const wrap = document.createElement('div');
    wrap.className = 'chart-wrap';
    wrap.append(svg);
    return wrap;
  }

  function renderSources(sources) {
    const details = document.createElement('details');
    details.className = 'sources';
    const summary = document.createElement('summary');
    summary.textContent = t('sources', { n: sources.length });
    details.append(summary);

    const list = document.createElement('ul');
    list.className = 'source-list';
    for (const source of sources) {
      const item = document.createElement('li');
      item.className = 'source-item';
      const head = document.createElement('div');
      head.className = 'source-head';
      const entity = document.createElement('span');
      entity.className = 'source-entity';
      entity.textContent = source.entitySet || source.entityType || 'D365';
      head.append(entity);
      const badge = document.createElement('span');
      badge.className = `badge ${source.complete ? 'ok' : 'partial'}`;
      badge.textContent = source.complete ? t('complete_data') : t('partial_data');
      head.append(badge);
      item.append(head);

      const meta = document.createElement('span');
      meta.className = 'source-meta';
      const rowText =
        typeof source.totalMatches === 'number'
          ? t('rows_returned', { n: source.rowsReturned ?? 0, total: source.totalMatches })
          : t('source_rows', { n: source.rowsReturned ?? 0 });
      meta.textContent = `${t('source_more', { operation: source.operation || 'query' })} · ${rowText}`;
      item.append(meta);

      if (source.notes && source.notes.length > 0) {
        const note = document.createElement('span');
        note.className = 'source-note';
        note.textContent = source.notes.join(' ');
        item.append(note);
      }
      list.append(item);
    }
    details.append(list);
    return details;
  }

  function renderStatusEvent(update) {
    dom.statusPanel.hidden = false;
    const labelKey = `phase_${update.phase}`;
    const label = t(labelKey);
    dom.statusLabel.textContent = label;
    // Tool names, entity names and query details are internal; the status
    // panel only shows the business phase.
    dom.statusDetail.textContent = '';

    const key = update.phase;
    const last = state.statusSteps[state.statusSteps.length - 1];
    if (!last || last.key !== key) {
      state.statusSteps.push({ key, label });
      if (state.statusSteps.length > 8) state.statusSteps.shift();
    } else {
      last.label = label;
    }
    renderStatusSteps();
  }

  function renderStatusSteps() {
    dom.statusSteps.replaceChildren();
    state.statusSteps.forEach((step, index) => {
      const item = document.createElement('li');
      item.className = 'status-step';
      if (index === state.statusSteps.length - 1) item.classList.add('active');
      else item.classList.add('done');
      item.textContent = step.label;
      dom.statusSteps.append(item);
    });
  }

  function hideStatus() {
    dom.statusPanel.hidden = true;
    dom.statusSteps.replaceChildren();
    dom.statusLabel.textContent = t('working');
    dom.statusDetail.textContent = '';
    state.statusSteps = [];
  }

  function scrollToBottom(force) {
    requestAnimationFrame(() => {
      if (force || dom.messages.scrollHeight - dom.messages.scrollTop - dom.messages.clientHeight < 180) {
        dom.messages.scrollTop = dom.messages.scrollHeight;
      }
    });
  }

  const IMAGE_MAX_BYTES = 2 * 1024 * 1024;
  const EXCEL_MAX_BYTES = 4 * 1024 * 1024;
  const IMAGE_MAX_PER_MESSAGE = 3;
  const EXCEL_MAX_PER_MESSAGE = 2;
  const ATTACHMENT_MAX_PER_MESSAGE = 5;
  const IMAGE_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
  const EXCEL_MIME_TYPES = new Set([
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel.sheet.macroenabled.12',
    'application/octet-stream',
  ]);

  function attachmentKind(file) {
    if (IMAGE_MIME_TYPES.has(file.type)) return 'image';
    if (EXCEL_MIME_TYPES.has(file.type) || /\.xls[mx]$/i.test(file.name)) return 'excel';
    return null;
  }

  function pendingCount(kind) {
    return state.pendingAttachments.filter((item) => item.kind === kind).length;
  }

  function updateComposer() {
    const length = dom.input.value.length;
    const hasText = dom.input.value.trim().length > 0;
    dom.send.disabled = state.sending || (!hasText && state.pendingAttachments.length === 0);
    dom.attach.disabled = state.sending || state.pendingAttachments.length >= ATTACHMENT_MAX_PER_MESSAGE;
    dom.stop.hidden = !state.sending;
    dom.charCount.textContent = length > 3_200 ? `${length} / 4000` : '';
    dom.charCount.classList.toggle('limit', length > 3_800);
    const lines = dom.input.value.split('\n').length;
    dom.input.rows = Math.max(1, Math.min(6, lines));
  }

  function renderPendingAttachments() {
    dom.imagePreviews.replaceChildren();
    dom.imagePreviews.hidden = state.pendingAttachments.length === 0;
    for (const attachment of state.pendingAttachments) {
      const item = document.createElement('div');
      item.className = attachment.kind === 'image' ? 'image-preview' : 'image-preview file-preview';
      if (attachment.kind === 'image') {
        const thumbnail = document.createElement('img');
        thumbnail.src = attachment.url;
        thumbnail.alt = attachment.name || t('attach_image');
        thumbnail.loading = 'lazy';
        item.append(thumbnail);
      } else {
        const icon = document.createElement('span');
        icon.className = 'file-preview-icon';
        icon.textContent = '▦';
        icon.setAttribute('aria-hidden', 'true');
        const label = document.createElement('span');
        label.className = 'file-preview-name';
        label.textContent = attachment.name || t('excel_attachment');
        label.title = label.textContent;
        item.append(icon, label);
      }
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'image-preview-remove';
      remove.textContent = '×';
      remove.setAttribute('aria-label', `${t('image_remove')}${attachment.name ? `: ${attachment.name}` : ''}`);
      remove.addEventListener('click', () => {
        state.pendingAttachments = state.pendingAttachments.filter((candidate) => candidate.id !== attachment.id);
        renderPendingAttachments();
        updateComposer();
      });
      item.append(remove);
      dom.imagePreviews.append(item);
    }
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }

  async function addAttachmentFiles(files) {
    const incoming = Array.from(files || []);
    if (incoming.length === 0) return;
    let added = 0;
    const addedByKind = { image: 0, excel: 0 };
    for (const file of incoming) {
      if (state.pendingAttachments.length + added >= ATTACHMENT_MAX_PER_MESSAGE) {
        toast(t('attachment_limit'), true);
        break;
      }
      const kind = attachmentKind(file);
      if (!kind) {
        toast(t('image_unsupported'), true);
        continue;
      }
      if (kind === 'image' && !supportsImages()) {
        toast(t('model_text_only'), true);
        continue;
      }
      if (kind === 'image' && pendingCount('image') + addedByKind.image >= IMAGE_MAX_PER_MESSAGE) {
        toast(t('image_limit'), true);
        continue;
      }
      if (kind === 'excel' && pendingCount('excel') + addedByKind.excel >= EXCEL_MAX_PER_MESSAGE) {
        toast(t('excel_limit'), true);
        continue;
      }
      const maxBytes = kind === 'image' ? IMAGE_MAX_BYTES : EXCEL_MAX_BYTES;
      if (file.size > maxBytes) {
        toast(t('image_too_large'), true);
        continue;
      }
      try {
        const url = await readFileAsDataUrl(file);
        state.pendingAttachments.push({
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          kind,
          url,
          name: file.name,
          bytes: file.size,
        });
        added += 1;
        addedByKind[kind] += 1;
      } catch {
        toast(t('image_unsupported'), true);
      }
    }
    if (added > 0) {
      renderPendingAttachments();
      updateComposer();
      dom.input.focus();
    }
    dom.imageInput.value = '';
  }

  async function consumeSse(response, onEvent) {
    if (!response.body) throw new ApiError(t('no_response'), 0, 'NO_BODY');
    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    const parseBlock = (block) => {
      let event = 'message';
      const data = [];
      for (const line of block.split('\n')) {
        if (line.startsWith(':')) continue;
        if (line.startsWith('event:')) event = line.slice(6).trim();
        else if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''));
      }
      if (data.length === 0) return;
      try {
        onEvent(event, JSON.parse(data.join('\n')));
      } catch {
        // Ignore malformed progress events; the final event is authoritative.
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let boundary = buffer.indexOf('\n\n');
      while (boundary >= 0) {
        const block = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        parseBlock(block);
        boundary = buffer.indexOf('\n\n');
      }
    }
    buffer += decoder.decode();
    if (buffer.trim()) parseBlock(buffer);
  }

  async function sendMessage(rawText) {
    const text = String(rawText || '').trim();
    if ((!text && state.pendingAttachments.length === 0) || state.sending) return;

    const sentAttachments = state.pendingAttachments.slice();
    const sentImageFiles = sentAttachments.filter((item) => item.kind === 'image');
    const sentExcelFiles = sentAttachments.filter((item) => item.kind === 'excel');
    const tempId = `temp-${Date.now()}`;
    const tempMessage = {
      id: tempId,
      role: 'user',
      content: text,
      createdAt: new Date().toISOString(),
      ...(sentImageFiles.length > 0 ? { images: sentImageFiles } : {}),
      ...(sentExcelFiles.length > 0 ? { files: sentExcelFiles } : {}),
    };
    const restoreAttachments = () => {
      if (state.pendingAttachments.length === 0 && sentAttachments.length > 0) {
        state.pendingAttachments = sentAttachments.slice();
        renderPendingAttachments();
        updateComposer();
      }
    };
    dom.messages.append(renderMessage(tempMessage));
    setEmptyVisible(false);
    scrollToBottom(true);

    let thinkingEl = null;
    state.sending = true;
    state.abort = new AbortController();
    state.statusSteps = [];
    updateComposer();
    dom.statusPanel.hidden = false;
    dom.statusLabel.textContent = t('phase_thinking');
    dom.statusDetail.textContent = '';
    dom.statusSteps.replaceChildren();

    // Visible loading indicator in the chat itself, replaced by the answer.
    thinkingEl = document.createElement('article');
    thinkingEl.className = 'message assistant message-thinking';
    thinkingEl.setAttribute('aria-live', 'polite');
    const thinkingAvatar = document.createElement('div');
    thinkingAvatar.className = 'message-avatar';
    thinkingAvatar.setAttribute('aria-hidden', 'true');
    thinkingAvatar.innerHTML = ICONS.assistant;
    const thinkingBody = document.createElement('div');
    thinkingBody.className = 'message-body';
    const thinkingIndicator = document.createElement('div');
    thinkingIndicator.className = 'thinking-indicator';
    const thinkingSpinner = document.createElement('span');
    thinkingSpinner.className = 'spinner';
    thinkingSpinner.setAttribute('aria-hidden', 'true');
    const thinkingLabel = document.createElement('span');
    thinkingLabel.textContent = t('thinking');
    thinkingIndicator.append(thinkingSpinner, thinkingLabel);
    thinkingBody.append(thinkingIndicator);
    thinkingEl.append(thinkingAvatar, thinkingBody);
    dom.messages.append(thinkingEl);

    dom.input.value = '';
    state.pendingAttachments = [];
    renderPendingAttachments();
    updateComposer();
    scrollToBottom(true);

    let ready = false;
    let finalConversation = null;
    let sawError = false;

    const handleEvent = (event, data) => {
      if (event === 'ready') {
        ready = true;
        if (!state.current) {
          state.current = {
            id: data.conversationId,
            title: data.title || t('new_chat'),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            messages: [],
          };
        } else {
          state.current.title = data.title || state.current.title;
        }
        if (data.userMessage && data.userMessage.id) {
          const tempElement = dom.messages.querySelector(`[data-message-id="${tempId}"]`);
          if (tempElement) tempElement.dataset.messageId = data.userMessage.id;
        }
        updateTitle();
      } else if (event === 'status' && data) {
        renderStatusEvent(data);
      } else if (event === 'final' && data) {
        if (data.conversation) {
          finalConversation = data.conversation;
          state.current = data.conversation;
          renderConversation(data.conversation);
        }
        hideStatus();
        void refreshConversations(false);
      } else if (event === 'error') {
        sawError = true;
        hideStatus();
        const error = (data && data.error) || {};
        const message = friendlyApiError(error);
        if (!ready) {
          const tempElement = dom.messages.querySelector(`[data-message-id="${tempId}"]`);
          if (tempElement) tempElement.remove();
          restoreAttachments();
          setEmptyVisible(dom.messages.children.length === 0);
        } else {
          dom.messages.append(renderMessage({ id: `error-${Date.now()}`, role: 'assistant', content: message, createdAt: new Date().toISOString() }, { error: message }));
        }
        toast(message, true);
      }
    };

    try {
      const headers = apiHeaders({ 'Content-Type': 'application/json' });
      const response = await fetch('/api/chat/stream', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: text,
          ...(sentImageFiles.length > 0 ? { images: sentImageFiles.map((item) => ({ url: item.url, name: item.name })) } : {}),
          ...(sentExcelFiles.length > 0 ? { files: sentExcelFiles.map((item) => ({ url: item.url, name: item.name })) } : {}),
          ...(state.current && state.current.id ? { conversationId: state.current.id } : {}),
          ...(state.aiModel ? { model: state.aiModel } : {}),
          locale: state.lang,
        }),
        signal: state.abort.signal,
      });

      if (!response.ok) {
        const raw = await response.text();
        let payload = null;
        try {
          payload = JSON.parse(raw);
        } catch {
          payload = null;
        }
        const error = (payload && payload.error) || {};
        if (response.status === 401) redirectToLogin();
        throw new ApiError(
          response.status === 401 ? t('session_expired') : friendlyApiError(error),
          response.status,
          error.code,
        );
      }

      await consumeSse(response, handleEvent);

      if (!finalConversation && !sawError) {
        if (!ready) {
          const tempElement = dom.messages.querySelector(`[data-message-id="${tempId}"]`);
          if (tempElement) tempElement.remove();
          restoreAttachments();
        }
        dom.messages.append(
          renderMessage(
            { id: `error-${Date.now()}`, role: 'assistant', content: t('no_response'), createdAt: new Date().toISOString() },
            { error: t('no_response') },
          ),
        );
        setEmptyVisible(false);
        toast(t('no_response'), true);
      }
    } catch (error) {
      hideStatus();
      if (error && error.name === 'AbortError') {
        toast(t('stopped'));
        if (!ready) {
          const tempElement = dom.messages.querySelector(`[data-message-id="${tempId}"]`);
          if (tempElement) tempElement.remove();
          restoreAttachments();
          setEmptyVisible(dom.messages.children.length === 0);
        }
      } else {
        if (!ready) {
          const tempElement = dom.messages.querySelector(`[data-message-id="${tempId}"]`);
          if (tempElement) tempElement.remove();
          restoreAttachments();
        }
        const message = error && error.message ? error.message : t('failed_answer');
        if (ready) {
          dom.messages.append(
            renderMessage(
              { id: `error-${Date.now()}`, role: 'assistant', content: message, createdAt: new Date().toISOString() },
              { error: message },
            ),
          );
        }
        setEmptyVisible(dom.messages.children.length === 0);
        toast(message, true);
      }
    } finally {
      state.sending = false;
      state.abort = null;
      hideStatus();
      if (thinkingEl) thinkingEl.remove();
      updateComposer();
      if (finalConversation) {
        setEmptyVisible(false);
        scrollToBottom(true);
      } else if (state.current && state.current.id) {
        void refreshConversations(false);
      }
    }
  }

  function openSidebar() {
    dom.sidebar.classList.add('open');
    dom.sidebarBackdrop.hidden = false;
  }

  function closeSidebar() {
    dom.sidebar.classList.remove('open');
    dom.sidebarBackdrop.hidden = true;
  }

  async function renameConversation(conversation) {
    const result = await openModal({
      title: t('rename_title'),
      body: t('rename_body'),
      input: true,
      inputLabel: t('rename_title'),
      inputValue: conversation.title,
      confirmText: t('rename'),
      onConfirm: (value) => {
        const title = String(value || '').trim();
        if (!title) return false;
        return api(`/api/conversations/${encodeURIComponent(conversation.id)}`, {
          method: 'PATCH',
          body: { title },
        }).then(() => {
          toast(t('rename'));
          return true;
        });
      },
    });
    if (result) {
      if (state.current && state.current.id === conversation.id) {
        state.current.title = result;
        updateTitle();
      }
      await refreshConversations(false);
    }
  }

  async function deleteConversation(conversation) {
    const confirmed = await openModal({
      title: t('delete_title'),
      body: t('delete_body'),
      confirmText: t('delete'),
      danger: true,
      onConfirm: () =>
        api(`/api/conversations/${encodeURIComponent(conversation.id)}`, {
          method: 'DELETE',
        }).then(() => true),
    });
    if (confirmed) {
      if (state.current && state.current.id === conversation.id) newChat();
      await refreshConversations(false);
    }
  }

  function openModal(options) {
    if (state.modal) closeModal(false);
    state.lastFocus = document.activeElement;
    state.modal = { options, resolve: null };
    const promise = new Promise((resolve) => {
      if (state.modal) state.modal.resolve = resolve;
    });

    dom.modalTitle.textContent = options.title || '';
    dom.modalBody.textContent = options.body || '';
    dom.modalBody.hidden = !options.body;
    dom.modalField.hidden = !options.input;
    dom.modalError.hidden = true;
    dom.modalError.textContent = '';
    dom.modalConfirm.classList.toggle('danger', Boolean(options.danger));
    dom.modalConfirm.textContent = options.confirmText || t('confirm');
    dom.modalCancel.hidden = Boolean(options.hideCancel);
    if (options.input) {
      dom.modalInputLabel.textContent = options.inputLabel || '';
      dom.modalInput.type = options.inputType || 'text';
      dom.modalInput.value = options.inputValue || '';
      dom.modalInput.placeholder = options.inputPlaceholder || '';
      dom.modalInput.autocomplete = options.inputType === 'password' ? 'current-password' : 'off';
    }
    dom.modalBackdrop.hidden = false;
    setTimeout(() => {
      (options.input ? dom.modalInput : dom.modalConfirm).focus();
    }, 10);
    return promise;
  }

  function closeModal(value) {
    if (!state.modal) return;
    const modal = state.modal;
    state.modal = null;
    state.modalBusy = false;
    dom.modalBackdrop.hidden = true;
    dom.modalConfirm.disabled = false;
    if (modal.resolve) modal.resolve(value);
    if (state.lastFocus && typeof state.lastFocus.focus === 'function') {
      try {
        state.lastFocus.focus();
      } catch {
        // ignore
      }
    }
    state.lastFocus = null;
  }

  async function handleModalConfirm() {
    if (!state.modal || state.modalBusy) return;
    const options = state.modal.options;
    const value = options.input ? dom.modalInput.value : undefined;
    state.modalBusy = true;
    dom.modalConfirm.disabled = true;
    try {
      const result = options.onConfirm ? await options.onConfirm(value) : true;
      if (result === false) {
        state.modalBusy = false;
        dom.modalConfirm.disabled = false;
        return;
      }
      closeModal(result === undefined ? value || true : result);
    } catch (error) {
      state.modalBusy = false;
      dom.modalConfirm.disabled = false;
      dom.modalError.textContent = error.message || t('request_failed');
      dom.modalError.hidden = false;
    }
  }

  function currentModelEntry() {
    return state.aiModelEntry || state.aiModels.find((entry) => entry.active) || state.aiModels[0] || null;
  }

  function supportsImages() {
    const entry = currentModelEntry();
    return !entry || entry.supportsImages !== false;
  }

  function applyModelCapabilities(showNotice = false) {
    const canUseImages = supportsImages();
    dom.imageInput.accept = canUseImages
      ? 'image/png,image/jpeg,image/webp,image/gif,.xlsx,.xlsm,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel.sheet.macroEnabled.12'
      : '.xlsx,.xlsm,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel.sheet.macroEnabled.12';
    if (!canUseImages) {
      const remaining = state.pendingAttachments.filter((item) => item.kind !== 'image');
      if (remaining.length !== state.pendingAttachments.length) {
        state.pendingAttachments = remaining;
        renderPendingAttachments();
        if (showNotice) toast(t('model_text_only'), true);
      }
    }
    updateComposer();
  }

  async function loadModels() {
    try {
      const data = await api('/api/ai/models');
      const models = Array.isArray(data && data.models) ? data.models : [];
      state.aiModels = models;
      dom.modelSelect.replaceChildren();
      for (const entry of models) {
        const option = document.createElement('option');
        option.value = entry.model;
        const badges = [];
        if (entry.supportsImages === false) badges.push(t('model_text_only_badge'));
        if (entry.available === false) badges.push(t('model_unavailable_badge'));
        option.textContent = badges.length > 0 ? `${entry.label} · ${badges.join(' · ')}` : entry.label;
        dom.modelSelect.append(option);
      }
      const remembered = localStorage.getItem(LS_MODEL);
      const preferred =
        models.find((entry) => entry.model === remembered && entry.available !== false) ||
        models.find((entry) => entry.active && entry.available !== false) ||
        models.find((entry) => entry.available !== false) ||
        models[0] ||
        null;
      state.aiModel = preferred ? preferred.model : null;
      state.aiModelEntry = preferred;
      if (preferred) dom.modelSelect.value = preferred.model;
      applyModelCapabilities();
      if (remembered && preferred && remembered !== preferred.model) {
        if (models.some((entry) => entry.model === remembered)) toast(t('model_not_available'), true);
        localStorage.removeItem(LS_MODEL);
      }
    } catch (error) {
      toast(t('model_switch_failed'), true);
    }
  }

  async function loadHealth() {
    try {
      const health = await api('/api/health');
      state.health = health;
      updateMetaPill(health.metadata);
      updateDashboardStatus();
      if (health.ai && health.ai.configured === false) {
        toast(t('ai_not_configured'), true);
      }
      if (health.d365 && health.d365.configured === false) {
        toast(t('d365_setup_required'), true);
      }
    } catch (error) {
      toast(error.message, true);
    }
  }

  async function bootstrapConversations() {
    if (state.conversationsLoaded || state.conversationsLoading) return;
    state.conversationsLoading = true;
    try {
      const data = await api('/api/conversations');
      state.conversations = Array.isArray(data && data.conversations) ? data.conversations : [];
      state.conversationsLoaded = true;
      renderConversations();
      if (!state.current && state.view === 'chat') {
        setEmptyVisible(true);
        updateTitle();
      }
      try {
        const metadata = await api('/api/metadata/status');
        if (state.health) state.health.metadata = metadata;
        updateMetaPill(metadata);
      } catch {
        // Metadata status is non-critical; health already showed a summary.
      }
    } catch (error) {
      toast(error.message, true);
    } finally {
      state.conversationsLoading = false;
    }
  }

  async function refreshMetadata() {
    dom.refreshMetadata.disabled = true;
    toast(t('refreshing_metadata'));
    try {
      const status = await api('/api/metadata/refresh', { method: 'POST' });
      if (state.health) state.health.metadata = status;
      updateMetaPill(status);
      toast(t('metadata_refreshed'));
    } catch (error) {
      toast(error.message, true);
    } finally {
      dom.refreshMetadata.disabled = false;
    }
  }

  function bindEvents() {
    window.addEventListener('popstate', () => {
      const match = window.location.pathname.match(/^\/modules\/([^/]+)\/?$/);
      if (match) {
        try { openModule(decodeURIComponent(match[1])); } catch { setView('dashboard', { silent: true }); }
      } else if (window.location.pathname === '/spreadsheet') {
        setView('spreadsheet', { silent: true });
      } else if (window.location.pathname === '/intelligence') {
        setView('intelligence', { silent: true });
      } else if (state.activeModule) {
        closeModule();
      } else if (state.view === 'spreadsheet') {
        setView('dashboard', { silent: true });
      }
    });
    dom.composer.addEventListener('submit', (event) => {
      event.preventDefault();
      if (state.sending) return;
      void sendMessage(dom.input.value);
    });

    dom.input.addEventListener('input', updateComposer);
    dom.attach.addEventListener('click', () => dom.imageInput.click());
    dom.imageInput.addEventListener('change', () => {
      void addAttachmentFiles(dom.imageInput.files);
    });
    dom.input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        if (!state.sending && (dom.input.value.trim() || state.pendingAttachments.length > 0)) {
          void sendMessage(dom.input.value);
        }
      }
    });

    dom.stop.addEventListener('click', () => {
      if (state.abort) state.abort.abort();
    });

    dom.newChat.addEventListener('click', newChat);
    dom.dashboardNav.addEventListener('click', () => setView('dashboard'));
    dom.intelligenceNav.addEventListener('click', () => setView('intelligence'));
    dom.spreadsheetNav.addEventListener('click', openSpreadsheet);
    // chatNav and dashboardGoChat are hidden: dashboard is the only primary view
    if (dom.chatNav && !dom.chatNav.hidden) dom.chatNav.addEventListener('click', () => setView('chat'));
    if (dom.dashboardGoChat && !dom.dashboardGoChat.hidden) dom.dashboardGoChat.addEventListener('click', () => setView('chat'));
    dom.refreshDashboard.addEventListener('click', () => {
      void loadDashboard({ force: true });
    });
    if (dom.dataSourceToggle) dom.dataSourceToggle.addEventListener('change', () => { void changeDataSource(dom.dataSourceToggle.checked ? 'staging' : 'live'); });

    if (dom.leakageFilters) {
      dom.leakageFilters.addEventListener('submit', (event) => {
        event.preventDefault();
        state.leakageFilters = {
          dateFrom: dom.leakageDateFrom?.value || '',
          dateTo: dom.leakageDateTo?.value || '',
          compareDateFrom: dom.leakageCompareFrom?.value || '',
          compareDateTo: dom.leakageCompareTo?.value || '',
          company: dom.leakageCompany?.value?.trim() || '',
        };
        void loadDashboard({ force: true });
      });
    }
    if (dom.leakageReset) {
      dom.leakageReset.addEventListener('click', () => {
        state.leakageFilters = { dateFrom: '', dateTo: '', compareDateFrom: '', compareDateTo: '', company: '' };
        if (dom.leakageDateFrom) dom.leakageDateFrom.value = '';
        if (dom.leakageDateTo) dom.leakageDateTo.value = '';
        if (dom.leakageCompareFrom) dom.leakageCompareFrom.value = '';
        if (dom.leakageCompareTo) dom.leakageCompareTo.value = '';
        if (dom.leakageCompany) dom.leakageCompany.value = '';
        void loadDashboard({ force: true });
      });
    }
    dom.menuToggle.addEventListener('click', openSidebar);
    dom.sidebarClose.addEventListener('click', closeSidebar);
    dom.sidebarBackdrop.addEventListener('click', closeSidebar);

    dom.moduleBrowserClose.addEventListener('click', closeModule);
    dom.scanOpen.addEventListener('click', () => { void openScanner(); });
    dom.dashboardScan.addEventListener('click', () => { void openScanner(); });
    dom.dashboardConnectPhone.addEventListener('click', () => { void openDeviceConnection(); });
    dom.moduleConnectPhone.addEventListener('click', () => { void openDeviceConnection(); });
    dom.spreadsheetScan.addEventListener('click', () => { void openScanner(); });
    dom.spreadsheetConnectPhone.addEventListener('click', () => { void openDeviceConnection(); });
    dom.deviceStart.addEventListener('click', () => { void startDeviceConnection(); });
    dom.deviceCancel.addEventListener('click', () => { void cancelDeviceConnection(); });
    dom.deviceDialogClose.addEventListener('click', () => dom.deviceDialog.close());
    $('device-copy-result').addEventListener('click', async () => {
      if (!state.deviceConnection?.lastScan) return;
      try {
        await navigator.clipboard.writeText(state.deviceConnection.lastScan.payload);
        toast(state.lang === 'ar' ? 'تم نسخ نتيجة المسح.' : 'Scan result copied.');
      } catch { toast(state.lang === 'ar' ? 'تعذر نسخ النتيجة.' : 'Could not copy the result.', true); }
    });
    $('device-copy-link').addEventListener('click', async () => {
      if (!state.deviceConnection?.pairingUrl) return;
      try {
        await navigator.clipboard.writeText(state.deviceConnection.pairingUrl);
        toast(state.lang === 'ar' ? 'تم نسخ رابط الاقتران.' : 'Pairing link copied.');
      } catch { toast(state.lang === 'ar' ? 'تعذر نسخ الرابط.' : 'Could not copy the link.', true); }
    });
    dom.scanStart.addEventListener('click', () => { void startScanner(); });
    dom.scanClose.addEventListener('click', () => {
      stopScanner();
      if (dom.scannerDialog.open) dom.scannerDialog.close();
    });
    dom.scannerDialog.addEventListener('close', stopScanner);
    dom.moduleSearch.addEventListener('submit', submitModuleSearch);
    dom.moduleSearchInput.addEventListener('input', scheduleModuleSearch);
    dom.moduleSearchClear.addEventListener('click', clearModuleSearch);

    dom.spreadsheetUploadBtn.addEventListener('click', () => dom.spreadsheetFileInput.click());
    dom.spreadsheetReplaceBtn.addEventListener('click', () => dom.spreadsheetFileInput.click());
    dom.spreadsheetFileInput.addEventListener('change', () => {
      void uploadSpreadsheetFile(dom.spreadsheetFileInput.files && dom.spreadsheetFileInput.files[0]);
    });
    dom.spreadsheetSearch.addEventListener('submit', (event) => {
      event.preventDefault();
      applySpreadsheetTextSearch(dom.spreadsheetSearchInput.value);
    });
    dom.spreadsheetScanClear.addEventListener('click', clearSpreadsheetScan);
    dom.spreadsheetScanColumn.addEventListener('change', () => {
      state.spreadsheet.scanColumn = dom.spreadsheetScanColumn.value;
      state.spreadsheet.skip = 0;
      renderSpreadsheet();
    });
    dom.spreadsheetPageControls.addEventListener('click', (event) => {
      const button = event.target.closest('button.pager-btn');
      if (!button || button.disabled || !state.spreadsheet.table) return;
      const pageSize = state.spreadsheet.top > 0 ? state.spreadsheet.top : 25;
      const total = spreadsheetFilteredEntries().length;
      if (button.dataset.pageIndex) {
        const page = Number(button.dataset.pageIndex);
        if (!Number.isFinite(page) || page < 1) return;
        state.spreadsheet.skip = (page - 1) * pageSize;
      } else {
        switch (button.dataset.pageAction) {
          case 'first':
            state.spreadsheet.skip = 0;
            break;
          case 'prev':
            state.spreadsheet.skip = Math.max(0, state.spreadsheet.skip - pageSize);
            break;
          case 'next':
            state.spreadsheet.skip += pageSize;
            break;
          case 'last':
            state.spreadsheet.skip = Math.max(0, Math.floor((total - 1) / pageSize) * pageSize);
            break;
          default:
            return;
        }
      }
      renderSpreadsheet();
    });
    dom.spreadsheetPageSize.addEventListener('change', () => {
      const top = Number(dom.spreadsheetPageSize.value);
      if (!Number.isFinite(top) || top <= 0 || top === state.spreadsheet.top) return;
      state.spreadsheet.top = top;
      state.spreadsheet.skip = 0;
      renderSpreadsheet();
    });
    dom.spreadsheetTableWrap.addEventListener('change', (event) => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement)) return;
      if (input.classList.contains('row-select-all')) {
        setSpreadsheetPageSelection(input.checked);
        return;
      }
      if (input.classList.contains('row-select')) {
        if (!setSpreadsheetSelection(input.dataset.key, input.checked)) input.checked = false;
        syncSpreadsheetSelectionUi();
      }
    });
    dom.spreadsheetTableWrap.addEventListener('click', (event) => {
      if (event.target instanceof HTMLInputElement) return;
      const row = event.target.closest('tr[data-row-key]');
      if (!row) return;
      const checkbox = row.querySelector('input.row-select');
      if (!checkbox) return;
      checkbox.checked = !checkbox.checked;
      if (!setSpreadsheetSelection(checkbox.dataset.key, checkbox.checked)) checkbox.checked = false;
      syncSpreadsheetSelectionUi();
    });
    dom.spreadsheetExport.addEventListener('click', () => { void exportSelectedSpreadsheetRows(); });
    dom.spreadsheetSelectionClear.addEventListener('click', clearSpreadsheetSelection);

    dom.modulePageControls.addEventListener('click', (event) => {
      const button = event.target.closest('button.pager-btn');
      if (!button || button.disabled || state.records.loading || !state.activeModule) return;
      const pageSize = state.records.top > 0 ? state.records.top : 25;

      if (button.dataset.pageIndex) {
        const page = Number(button.dataset.pageIndex);
        if (!Number.isFinite(page) || page < 1) return;
        state.records.skip = (page - 1) * pageSize;
      } else {
        switch (button.dataset.pageAction) {
          case 'first':
            state.records.skip = 0;
            break;
          case 'prev':
            state.records.skip = Math.max(0, state.records.skip - pageSize);
            break;
          case 'next':
            state.records.skip += pageSize;
            break;
          case 'last': {
            const pageCount = modulePageCount();
            if (pageCount === null) return;
            state.records.skip = (pageCount - 1) * pageSize;
            break;
          }
          default:
            return;
        }
      }
      void loadModuleRecords();
    });
    dom.modulePageSize.addEventListener('change', () => {
      const top = Number(dom.modulePageSize.value);
      if (!Number.isFinite(top) || top <= 0 || top === state.records.top || !state.activeModule) return;
      state.records.top = top;
      state.records.skip = 0;
      state.records.selected.clear();
      state.records.rowByKey.clear();
      void loadModuleRecords();
    });
    dom.moduleTableWrap.addEventListener('change', (event) => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement)) return;
      if (input.classList.contains('row-select-all')) {
        setPageSelection(input.checked);
        return;
      }
      if (input.classList.contains('row-select')) {
        if (!setRecordSelection(input.dataset.key, input.checked)) input.checked = false;
        syncSelectionUi();
      }
    });
    dom.moduleTableWrap.addEventListener('click', (event) => {
      if (event.target instanceof HTMLInputElement) return;
      const row = event.target.closest('tr[data-row-key]');
      if (!row) return;
      const checkbox = row.querySelector('input.row-select');
      if (!checkbox || checkbox.disabled) return;
      checkbox.checked = !checkbox.checked;
      if (!setRecordSelection(checkbox.dataset.key, checkbox.checked)) checkbox.checked = false;
      syncSelectionUi();
    });
    dom.moduleExport.addEventListener('click', () => { void exportSelectedRecords(); });
    dom.moduleSelectionClear.addEventListener('click', clearModuleSelection);
    dom.logoutBtn.addEventListener('click', () => {
      void logout();
    });

    dom.refreshConversations.addEventListener('click', () => {
      void refreshConversations(true);
    });
    dom.refreshMetadata.addEventListener('click', () => {
      void refreshMetadata();
    });

    dom.langToggle.addEventListener('click', () => {
      state.lang = state.lang === 'ar' ? 'en' : 'ar';
      localStorage.setItem(LS_LANG, state.lang);
      applyLanguage();
      if (state.aiModels.length > 0) void loadModels();
    });

    dom.themeToggle.addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem(LS_THEME, state.theme);
      applyTheme();
    });

    dom.modelSelect.addEventListener('change', () => {
      const entry = state.aiModels.find((item) => item.model === dom.modelSelect.value);
      if (!entry) return;
      state.aiModel = entry.model;
      state.aiModelEntry = entry;
      localStorage.setItem(LS_MODEL, entry.model);
      applyModelCapabilities(true);
    });

    dom.modalCancel.addEventListener('click', () => closeModal(false));
    dom.modalConfirm.addEventListener('click', () => {
      void handleModalConfirm();
    });
    dom.modalBackdrop.addEventListener('click', (event) => {
      if (event.target === dom.modalBackdrop) closeModal(false);
    });
    dom.modalInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        void handleModalConfirm();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        if (state.modal) closeModal(false);
        else if (state.view === 'module' && state.activeModule) closeModule();
        else if (state.view === 'spreadsheet') setView('dashboard');
        else closeSidebar();
      }
    });
  }

  async function init() {
    bindEvents();
    applyLanguage();
    applyTheme();
    updateComposer();
    setEmptyVisible(true);
    updateViewChrome();

    if (await redirectFromStaticPreview()) return;
    if (!(await loadSession())) return;

    if (window.TouchIntelligence && typeof window.TouchIntelligence.mount === 'function') {
      window.TouchIntelligence.mount({
        t,
        toast,
        getLang: () => state.lang,
        getRole: () => (state.user && state.user.role) || 'viewer',
      });
    }

    await loadModels();
    await loadHealth();
    await loadDataSource();
    await loadDashboard();
    void preloadDashboardModuleRecords();
    if (window.location.pathname === '/spreadsheet') {
      setView('spreadsheet', { silent: true });
    } else if (window.location.pathname === '/intelligence') {
      setView('intelligence', { silent: true });
    }
    const moduleRoute = window.location.pathname.match(/^\/modules\/([^/]+)\/?$/);
    if (moduleRoute) {
      try {
        const moduleId = decodeURIComponent(moduleRoute[1]);
        await preloadModuleRecords(moduleId);
        openModule(moduleId);
      } catch { setView('dashboard', { silent: true }); }
    }
    void bootstrapConversations();
  }

  void init();
})();
