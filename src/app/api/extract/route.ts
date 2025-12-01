import { NextRequest, NextResponse } from 'next/server';

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

const FORM_OPTIONS = {
  analysts: [
    'Ambria Adams (1115590)',
    'Angie Gawrys (1061064)',
    'Carolina Artica (1213594)',
    'Celeste Betancourt (974349)',
    'Hey Jeong Ahn (865931)',
    'Keane Zideck (422375)',
    'Jed Cedana (880296)',
    'Luisa Niualiku (906112)',
    'Rowena Mata (461034)',
    'Jung Su (853927)',
    'MJ Loke (985171)'
  ],
  channels: [
    'Asia North', 'Pacific', 'Brazil', 'Carribbean', 'Central America',
    'Europe', 'Africa', 'Mexico', 'North America', 'Philippines', 'SANW', 'SAS'
  ],
  timeSlots: [
    '5:00AM-6:00AM', '6:00AM-7:00AM', '7:00AM-8:00AM', '8:00AM-9:00AM',
    '9:00AM-10:00AM', '10:00AM-11:00AM', '11:00AM-12:00PM', '12:00PM-1:00PM',
    '1:00PM-2:00PM', '2:00PM-3:00PM', '3:00PM-4:00PM', '4:00PM-5:00PM',
    '5:00PM-6:00PM', '6:00PM-7:00PM', '7:00PM-8:00PM', '8:00PM-9:00PM',
    '9:00PM-10:00PM', '10:00PM-11:00PM', '11:00PM-12:00AM', '12:00AM-1:00AM',
    '1:00AM-2:00AM', '2:00AM-3:00AM', '3:00AM-4:00AM', '4:00AM-5:00AM'
  ],
  responseTime: ['0-5 minutes', '6-10 minutes', '10-15 minutes', '15 minutes- up'],
  processFlow: [
    'Frontline Support', 'LMS-CC-FinxProc', 'LMS-CC-MemProc',
    'LMS-CC-Cloud', 'GSD-OPS-DIR', 'GSD-OPS-Conf-Rec-NA'
  ]
};

export async function POST(request: NextRequest) {
  try {
    const { chatText } = await request.json();

    if (!chatText) {
      return NextResponse.json({ error: 'No chat text provided' }, { status: 400 });
    }

    const prompt = `You are a data extraction assistant. Analyze this chat transcript and extract the following fields for a support report form.

CHAT TRANSCRIPT:
${chatText}

EXTRACT THESE FIELDS:
1. date_posted: The date the first message was posted (format: M/d/yyyy, e.g., 11/11/2024). If only month/day shown like "11/11", assume current year 2024.
2. case_number: Any case number mentioned (format like CSLUS1234567 or similar). If none found, return "No Case Number Posted"
3. cloud_channel: The channel name. Must be EXACTLY one of: ${FORM_OPTIONS.channels.join(', ')}.
   - Look for phrases like "SAS Collaboration Channel" = "SAS"
   - "Asia North" channel, "Pacific" channel, etc.
4. time_received: The time the FIRST message was posted. Return the matching time slot from: ${FORM_OPTIONS.timeSlots.join(', ')}
   - Example: if message at 10:46 AM, return "10:00AM-11:00AM"
5. response_timeframe: Calculate minutes between first message and MJ's (or analyst's) first response. Return EXACTLY one of: "0-5 minutes", "6-10 minutes", "10-15 minutes", "15 minutes- up"
6. process_flow: Where the request was directed. Return EXACTLY one of: ${FORM_OPTIONS.processFlow.join(', ')}
   - If mentions "Finxproc" or "FinxProc" = "LMS-CC-FinxProc"
   - If mentions "Memproc" = "LMS-CC-MemProc"
   - If just a general inquiry/help = "Frontline Support"
7. kb_used: Any KB article number mentioned. If none, return "No KB Attached"

IMPORTANT RULES:
- The analyst responding is typically MJ Loke
- Calculate response_timeframe by comparing the timestamp of the first incoming message to when MJ/analyst first replies
- For cloud_channel, look at the channel name in the header (e.g., "SAS Collaboration Channel" means "SAS")
- Return values EXACTLY as shown in the options above

Return ONLY a valid JSON object with these exact keys, no explanation or markdown:
{"date_posted":"","case_number":"","cloud_channel":"","time_received":"","response_timeframe":"","process_flow":"","kb_used":""}`;

    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          {
            role: 'system',
            content: 'You are a precise data extraction assistant. Always return valid JSON only, no markdown or explanation.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.1,
        max_tokens: 500,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Groq API error:', errorText);
      return NextResponse.json({ error: 'AI service error' }, { status: 500 });
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content || '';

    // Extract JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json({ error: 'Could not parse AI response' }, { status: 500 });
    }

    const extracted = JSON.parse(jsonMatch[0]);
    return NextResponse.json(extracted);

  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
