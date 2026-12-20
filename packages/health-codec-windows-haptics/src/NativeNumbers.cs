using System;using System.Globalization;
namespace HealthCodec.WindowsHaptics {
    public static class NativeNumbers {
        public const long Safe=9007199254740991L;
        public static object Ticks(long value){return value>Safe||value< -Safe?(object)value.ToString(CultureInfo.InvariantCulture):value;}
        public static long ReadTicks(object value,long minimum){
            long parsed;
            string text=value as string;
            if(text!=null){
                if(text.Length>19||!Int64.TryParse(text,NumberStyles.None,CultureInfo.InvariantCulture,out parsed)||parsed<=Safe||text!=parsed.ToString(CultureInfo.InvariantCulture))throw new ArgumentException("Canonical unsafe positive TimeSpan ticks required");
            }else{
                if(value==null||value is bool||!(value is byte||value is short||value is int||value is long||value is float||value is double||value is decimal))throw new ArgumentException("TimeSpan ticks required");
                if(value is double||value is float){double real=Convert.ToDouble(value,CultureInfo.InvariantCulture);if(Double.IsNaN(real)||Double.IsInfinity(real)||Math.Truncate(real)!=real||real>Safe||real<minimum)throw new ArgumentException("Exact safe integer ticks required");}
                decimal number=Convert.ToDecimal(value,CultureInfo.InvariantCulture);
                if(number!=Decimal.Truncate(number)||number>Safe||number<minimum)throw new ArgumentException("Safe integer TimeSpan ticks required");
                parsed=Decimal.ToInt64(number);
            }
            if(parsed<minimum)throw new ArgumentException("TimeSpan tick range");return parsed;
        }
    }
}
