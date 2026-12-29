# Read DXGI's current adapter names and boot-specific LUIDs. Use the value
# after the name in KITEWAKE_ADAPTER_LUID for one Chrome test process.
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;

public static class CampaignGpu {
    [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)]
    struct AdapterDesc {
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst=128)] public string Name;
        public uint VendorId, DeviceId, SubSysId, Revision;
        public UIntPtr DedicatedVideoMemory, DedicatedSystemMemory, SharedSystemMemory;
        public uint LowPart;
        public int HighPart;
    }

    [DllImport("dxgi.dll")]
    static extern int CreateDXGIFactory1(ref Guid iid, out IntPtr factory);
    [UnmanagedFunctionPointer(CallingConvention.StdCall)]
    delegate int EnumAdapters(IntPtr factory, uint index, out IntPtr adapter);
    [UnmanagedFunctionPointer(CallingConvention.StdCall)]
    delegate int GetDesc(IntPtr adapter, out AdapterDesc desc);
    static IntPtr Slot(IntPtr item, int index) {
        return Marshal.ReadIntPtr(Marshal.ReadIntPtr(item), index*IntPtr.Size);
    }

    public static void Print() {
        Guid id=new Guid("770aae78-f26f-4dba-a829-253c83d1b387");
        IntPtr factory,adapter;
        Marshal.ThrowExceptionForHR(CreateDXGIFactory1(ref id,out factory));
        try {
            // IDXGIFactory::EnumAdapters and IDXGIAdapter::GetDesc use slots 7 and 8.
            var next=Marshal.GetDelegateForFunctionPointer<EnumAdapters>(Slot(factory,7));
            for(uint i=0;next(factory,i,out adapter)==0;i++) {
                try {
                    var get=Marshal.GetDelegateForFunctionPointer<GetDesc>(Slot(adapter,8));
                    AdapterDesc desc;
                    Marshal.ThrowExceptionForHR(get(adapter,out desc));
                    Console.WriteLine("{0} (0x{1:X4})  {2},{3}",desc.Name,desc.DeviceId,desc.HighPart,desc.LowPart);
                } finally { Marshal.Release(adapter); }
            }
        } finally { Marshal.Release(factory); }
    }
}
"@
[CampaignGpu]::Print()
