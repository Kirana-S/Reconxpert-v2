import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const ledgerFile = formData.get('ledgerFile') as File;
    const company = formData.get('company') as string;

    if (!ledgerFile) {
      return NextResponse.json(
        { error: 'Ledger file is required' },
        { status: 400 }
      );
    }

    // Validate file types
    const allowedTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel'
    ];
    
    if (!allowedTypes.includes(ledgerFile.type)) {
      return NextResponse.json(
        { error: 'Only Excel files (.xlsx, .xls) are allowed' },
        { status: 400 }
      );
    }

    // Here you would typically:
    // 1. Save file to storage
    // 2. Process the Excel file
    // 3. Store results in a database
    // 4. Return the processed data or a reference ID

    console.log('Received file for company:', company);
    console.log('Ledger file:', ledgerFile.name, ledgerFile.size, 'bytes');

    // Example: Send file to your backend API if you have one
    // const backendFormData = new FormData();
    // backendFormData.append('ledgerFile', ledgerFile);
    // backendFormData.append('company', company);
    // 
    // const response = await fetch('http://your-backend-url/upload', {
    //   method: 'POST',
    //   body: backendFormData,
    // });

    return NextResponse.json({
      success: true,
      message: 'File uploaded successfully',
      company: company,
      file: ledgerFile.name
    });

  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Failed to process upload' },
      { status: 500 }
    );
  }
}
